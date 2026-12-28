import assert from "node:assert/strict";
import test from "node:test";
import {
  buildAdminDashboardMetricCards,
} from "../src/lib/admin-dashboard.ts";
import {
  createPaginatedListController,
  resolvePaginationAfterDelete,
  SEARCH_DEBOUNCE_MS,
  validateCategoryImageFile,
} from "../src/lib/admin-list.ts";
import {
  deleteOperator,
  listAllActiveOperators,
  listOperators,
} from "../src/services/operator.service.ts";

function createFakeTimers() {
  let nextId = 1;
  const tasks = new Map();

  const setTimer = (fn, ms) => {
    const id = nextId++;
    tasks.set(id, { fn, ms });
    return id;
  };

  const clearTimer = (id) => {
    tasks.delete(id);
  };

  const flushNext = () => {
    const entry = tasks.entries().next().value;
    if (!entry) return null;
    const [id, task] = entry;
    tasks.delete(id);
    task.fn();
    return task.ms;
  };

  const pendingDelays = () => Array.from(tasks.values(), (task) => task.ms);

  return { setTimer, clearTimer, flushNext, pendingDelays };
}

async function flushMicrotasks() {
  for (let i = 0; i < 10; i += 1) {
    await Promise.resolve();
  }
}

test("createPaginatedListController debounces search by 300ms and clears stale errors on refetch", async () => {
  assert.equal(SEARCH_DEBOUNCE_MS, 300);
  const timers = createFakeTimers();

  let loading = false;
  let errorMessage = null;
  let items = [];
  let meta = { page: 1, limit: 10, total: 0, totalPages: 1 };
  const observedSnapshotsInsideFetch = [];
  const fetchCalls = [];
  let shouldFailNext = false;

  const controller = createPaginatedListController(
    async (query) => {
      fetchCalls.push(query);
      observedSnapshotsInsideFetch.push({ loading, errorMessage });

      if (shouldFailNext) {
        throw new Error("Temporary backend outage");
      }

      return {
        data: [{ id: `item-${query.page}-${query.search ?? "all"}` }],
        meta: {
          page: query.page,
          limit: 10,
          total: 1,
          totalPages: 1,
        },
      };
    },
    "Fallback error",
    {
      onLoadingChange: (nextLoading) => {
        loading = nextLoading;
      },
      onErrorChange: (nextError) => {
        errorMessage = nextError;
      },
      onDataChange: (nextItems, nextMeta) => {
        items = nextItems;
        meta = nextMeta;
      },
    },
    {
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    },
  );

  // Rapid typing should coalesce into a single 300ms delayed fetch
  controller.scheduleFetch({ search: "r", page: 1 });
  controller.scheduleFetch({ search: "ra", page: 1 });
  controller.scheduleFetch({ search: "rah", page: 1 });
  assert.deepEqual(timers.pendingDelays(), [300]);
  assert.equal(fetchCalls.length, 0);

  timers.flushNext();
  await flushMicrotasks();

  assert.equal(fetchCalls.length, 1);
  assert.deepEqual(fetchCalls[0], { search: "rah", page: 1 });
  assert.equal(loading, false);
  assert.equal(errorMessage, null);
  assert.deepEqual(items, [{ id: "item-1-rah" }]);

  // Non-search filter change should run with 0ms delay and propagate errors
  shouldFailNext = true;
  controller.scheduleFetch({ search: "rah", page: 2 });
  assert.deepEqual(timers.pendingDelays(), [0]);
  timers.flushNext();
  await flushMicrotasks();

  assert.equal(loading, false);
  assert.equal(errorMessage, "Temporary backend outage");

  // Subsequent refetch must immediately clear stale error and show loading before awaiting response
  shouldFailNext = false;
  controller.scheduleFetch({ search: "rah", page: 3 });
  assert.deepEqual(timers.pendingDelays(), [0]);
  timers.flushNext();
  await flushMicrotasks();

  assert.deepEqual(observedSnapshotsInsideFetch[2], {
    loading: true,
    errorMessage: null,
  });
  assert.equal(loading, false);
  assert.equal(errorMessage, null);
  assert.equal(meta.page, 3);
  controller.dispose();
});

test("createPaginatedListController discards stale out-of-order responses", async () => {
  const timers = createFakeTimers();
  const resolvers = new Map();
  let items = [];
  let meta = { page: 1, limit: 10, total: 0, totalPages: 1 };

  const controller = createPaginatedListController(
    (query) =>
      new Promise((resolve) => {
        resolvers.set(query.page, resolve);
      }),
    "Fallback error",
    {
      onLoadingChange: () => {},
      onErrorChange: () => {},
      onDataChange: (nextItems, nextMeta) => {
        items = nextItems;
        meta = nextMeta;
      },
    },
    {
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    },
  );

  controller.scheduleFetch({ page: 1 });
  timers.flushNext();
  await flushMicrotasks();

  controller.scheduleFetch({ page: 2 });
  timers.flushNext();
  await flushMicrotasks();

  // Resolve newer request first
  resolvers.get(2)({
    data: [{ id: "newer-page-2" }],
    meta: { page: 2, limit: 10, total: 20, totalPages: 2 },
  });
  await flushMicrotasks();

  // Resolve older request late; must be ignored
  resolvers.get(1)({
    data: [{ id: "stale-page-1" }],
    meta: { page: 1, limit: 10, total: 20, totalPages: 2 },
  });
  await flushMicrotasks();

  assert.deepEqual(items, [{ id: "newer-page-2" }]);
  assert.equal(meta.page, 2);
  controller.dispose();
});

test("listOperators sends query filters and preserves pagination metadata", async (t) => {
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];

  globalThis.fetch = async (url) => {
    const target = String(url);
    requestedUrls.push(target);

    if (target === "/api/auth/token") {
      return new Response(JSON.stringify({ token: "test-jwt" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Operators fetched",
        data: [
          {
            id: "op-2",
            name: "Rahim",
            email: "rahim@example.com",
            role: "OPERATOR",
            isActive: true,
            createdAt: "2026-01-01T00:00:00.000Z",
            updatedAt: "2026-01-01T00:00:00.000Z",
          },
        ],
        meta: { page: 2, limit: 10, total: 15, totalPages: 2 },
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  };

  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const res = await listOperators({
    search: "rahim",
    isActive: "true",
    page: 2,
    limit: 10,
    sortOrder: "asc",
  });

  assert.equal(res.data.length, 1);
  assert.equal(res.data[0].id, "op-2");
  assert.deepEqual(res.meta, { page: 2, limit: 10, total: 15, totalPages: 2 });

  const backendUrl = requestedUrls.find((u) => u.includes("/operators"));
  assert.ok(backendUrl);
  const parsed = new URL(backendUrl);
  assert.equal(parsed.searchParams.get("search"), "rahim");
  assert.equal(parsed.searchParams.get("isActive"), "true");
  assert.equal(parsed.searchParams.get("page"), "2");
  assert.equal(parsed.searchParams.get("limit"), "10");
  assert.equal(parsed.searchParams.get("sortOrder"), "asc");
});

test("listAllActiveOperators collects all pages of active operators", async (t) => {
  const originalFetch = globalThis.fetch;
  const requestedPages = [];

  globalThis.fetch = async (url) => {
    const target = String(url);
    if (target === "/api/auth/token") {
      return new Response(JSON.stringify({ token: "test-jwt" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    const parsed = new URL(target);
    const page = Number(parsed.searchParams.get("page") ?? "1");
    requestedPages.push({
      page,
      limit: parsed.searchParams.get("limit"),
      isActive: parsed.searchParams.get("isActive"),
    });

    const pageData =
      page === 1
        ? [{ id: "op-1" }, { id: "op-2" }]
        : page === 2
          ? [{ id: "op-3" }, { id: "op-4" }]
          : [{ id: "op-5" }];

    return new Response(
      JSON.stringify({
        success: true,
        data: pageData,
        meta: { page, limit: 100, total: 5, totalPages: 3 },
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  };

  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const operators = await listAllActiveOperators();
  assert.deepEqual(
    operators.map((op) => op.id),
    ["op-1", "op-2", "op-3", "op-4", "op-5"],
  );
  assert.deepEqual(requestedPages, [
    { page: 1, limit: "100", isActive: "true" },
    { page: 2, limit: "100", isActive: "true" },
    { page: 3, limit: "100", isActive: "true" },
  ]);
});

test("deleteOperator surfaces backend 409 conflict message cleanly", async (t) => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url) => {
    if (String(url) === "/api/auth/token") {
      return new Response(JSON.stringify({ token: "test-jwt" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(
      JSON.stringify({
        success: false,
        message:
          "Cannot delete operator assigned to existing collection requests",
      }),
      {
        status: 409,
        headers: { "Content-Type": "application/json" },
      },
    );
  };

  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  await assert.rejects(
    () => deleteOperator("op-assigned"),
    /Cannot delete operator assigned to existing collection requests/,
  );
});

test("validateCategoryImageFile aligns with backend 4 MB limit and allowed MIME types", () => {
  const fourMb = 4 * 1024 * 1024;
  assert.equal(validateCategoryImageFile({ type: "image/jpeg", size: fourMb }), null);
  assert.equal(validateCategoryImageFile({ type: "image/png", size: 1024 }), null);
  assert.equal(validateCategoryImageFile({ type: "image/webp", size: 1024 }), null);
  assert.equal(validateCategoryImageFile({ type: "image/avif", size: 1024 }), null);

  assert.equal(
    validateCategoryImageFile({ type: "image/jpeg", size: fourMb + 1 }),
    "Image file size must not exceed 4 MB.",
  );
  assert.equal(
    validateCategoryImageFile({ type: "image/gif", size: 1024 }),
    "Invalid image format. Allowed: JPEG, PNG, WebP, or AVIF.",
  );
});

test("resolvePaginationAfterDelete updates totals and steps back when last item on page > 1 is removed", () => {
  const stayResult = resolvePaginationAfterDelete(3, {
    page: 2,
    limit: 10,
    total: 13,
    totalPages: 2,
  });
  assert.equal(stayResult.shouldStepBack, false);
  assert.equal(stayResult.nextPage, 2);
  assert.deepEqual(stayResult.nextMeta, {
    page: 2,
    limit: 10,
    total: 12,
    totalPages: 2,
  });

  const stepBackResult = resolvePaginationAfterDelete(1, {
    page: 2,
    limit: 10,
    total: 11,
    totalPages: 2,
  });
  assert.equal(stepBackResult.shouldStepBack, true);
  assert.equal(stepBackResult.nextPage, 1);
  assert.deepEqual(stepBackResult.nextMeta, {
    page: 1,
    limit: 10,
    total: 10,
    totalPages: 1,
  });

  const lastOnFirstPage = resolvePaginationAfterDelete(1, {
    page: 1,
    limit: 10,
    total: 1,
    totalPages: 1,
  });
  assert.equal(lastOnFirstPage.shouldStepBack, false);
  assert.equal(lastOnFirstPage.nextPage, 1);
  assert.deepEqual(lastOnFirstPage.nextMeta, {
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
});

test("buildAdminDashboardMetricCards reuses analytics data for Pending Requests and Scheduled Pickups", () => {
  const placeholderCards = buildAdminDashboardMetricCards(null);
  assert.equal(placeholderCards.length, 10);
  assert.equal(
    placeholderCards.find((c) => c.label === "Pending Requests")?.value,
    "—",
  );
  assert.equal(
    placeholderCards.find((c) => c.label === "Scheduled Pickups")?.value,
    "—",
  );

  const populatedCards = buildAdminDashboardMetricCards({
    summary: {
      totalRequests: 25,
      completedRequests: 11,
      totalCustomers: 18,
      activeOperators: 5,
      totalVerifiedRevenue: 4520.5,
      totalCollectedWeight: 192.4,
      totalRecyclableWeight: 140.2,
      totalNonRecyclableWeight: 52.2,
    },
    requestsByStatus: [
      { status: "REQUESTED", count: 6 },
      { status: "APPROVED", count: 3 },
      { status: "SCHEDULED", count: 4 },
      { status: "COMPLETED", count: 11 },
    ],
    monthlyRequestTrends: [],
    monthlyRevenueTrends: [],
    recyclingBreakdown: { recyclableWeight: 140.2, nonRecyclableWeight: 52.2 },
    wasteByCategory: [],
    areaWiseStats: [],
    recyclingCenterPerformance: [],
  });

  assert.equal(
    populatedCards.find((c) => c.label === "Pending Requests")?.value,
    "6",
  );
  assert.equal(
    populatedCards.find((c) => c.label === "Scheduled Pickups")?.value,
    "4",
  );
  assert.equal(
    populatedCards.find((c) => c.label === "Total Requests")?.value,
    "25",
  );
  assert.equal(
    populatedCards.find((c) => c.label === "Verified Revenue")?.value,
    "BDT 4,520.50",
  );
});
