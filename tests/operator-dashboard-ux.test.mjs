import assert from "node:assert/strict";
import test from "node:test";
import { validateImageFile } from "../src/lib/image-validation.ts";
import {
  calculateCollectionPreviewTotals,
  createCollectionSubmissionCoordinator,
  createScheduleDialogController,
  parseCollectionWeights,
  resolveCollectionProofPayload,
} from "../src/lib/operator-collection.ts";
import {
  buildOperatorStatCards,
  createOperatorDashboardController,
} from "../src/lib/operator-dashboard.ts";
import { createOperatorRecyclingController } from "../src/lib/operator-recycling.ts";
import {
  applyOperatorFilterChange,
  buildOperatorRequestsQuery,
  INITIAL_OPERATOR_REQUEST_FILTERS,
  OPERATOR_PAYMENT_STATUS_OPTIONS,
  OPERATOR_REQUEST_STATUS_OPTIONS,
} from "../src/lib/operator-requests.ts";
import {
  createPaginatedListController,
  resolvePaginationAfterDelete,
  SEARCH_DEBOUNCE_MS,
} from "../src/lib/paginated-list.ts";
import { buildApiUrl, normalizeApiBaseUrl } from "../src/services/api.ts";
import {
  listOperatorRequests,
  uploadCollectionProofImage,
} from "../src/services/operatorRequest.service.ts";
import { uploadMyAvatar } from "../src/services/user.service.ts";

function createFakeTimers() {
  let nextId = 1;
  const tasks = new Map();
  return {
    setTimer: (fn, ms) => {
      const id = nextId++;
      tasks.set(id, { fn, ms });
      return id;
    },
    clearTimer: (id) => {
      tasks.delete(id);
    },
    flushNext: () => {
      const entry = tasks.entries().next().value;
      if (!entry) return null;
      const [id, task] = entry;
      tasks.delete(id);
      task.fn();
      return task.ms;
    },
    pendingDelays: () => Array.from(tasks.values(), (t) => t.ms),
  };
}

async function flushMicrotasks() {
  for (let i = 0; i < 10; i += 1) {
    await Promise.resolve();
  }
}

test("4 MB upload validation and stale proofPublicId guard", () => {
  const fourMb = 4 * 1024 * 1024;
  assert.equal(
    validateImageFile({ type: "image/jpeg", size: fourMb }),
    null,
  );
  assert.equal(
    validateImageFile({ type: "image/png", size: fourMb + 1 }),
    "Image file size must not exceed 4 MB.",
  );
  assert.equal(
    validateImageFile({ type: "image/svg+xml", size: 512 }),
    "Invalid image format. Allowed: JPEG, PNG, WebP, or AVIF.",
  );

  // Matching uploaded proof retains publicId; manual URL override drops stale publicId
  assert.deepEqual(
    resolveCollectionProofPayload(
      "https://res.cloudinary.com/demo/a.jpg",
      "https://res.cloudinary.com/demo/a.jpg",
      "clean-bangla/collection-proofs/a",
    ),
    {
      collectionProofImage: "https://res.cloudinary.com/demo/a.jpg",
      collectionProofPublicId: "clean-bangla/collection-proofs/a",
    },
  );
  assert.deepEqual(
    resolveCollectionProofPayload(
      "https://example.com/custom-proof.jpg",
      "https://res.cloudinary.com/demo/a.jpg",
      "clean-bangla/collection-proofs/a",
    ),
    {
      collectionProofImage: "https://example.com/custom-proof.jpg",
    },
  );
});

test("API URL normalization strips trailing slashes across direct upload helpers", async (t) => {
  assert.equal(
    normalizeApiBaseUrl(" https://clean-bangla-backend.vercel.app/api/v1/// "),
    "https://clean-bangla-backend.vercel.app/api/v1",
  );
  assert.equal(
    buildApiUrl(
      "/operator/requests/upload-proof",
      "https://clean-bangla-backend.vercel.app/api/v1///",
    ),
    "https://clean-bangla-backend.vercel.app/api/v1/operator/requests/upload-proof",
  );

  const originalFetch = globalThis.fetch;
  const calledUrls = [];

  globalThis.fetch = async (url) => {
    const target = String(url);
    calledUrls.push(target);
    if (target === "/api/auth/token") {
      return new Response(JSON.stringify({ token: "jwt-token" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(
      JSON.stringify({
        success: true,
        data: { url: "https://example.com/img.png", publicId: "pub-1" },
      }),
      { status: 201, headers: { "Content-Type": "application/json" } },
    );
  };

  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  const file = new File(["img"], "proof.png", { type: "image/png" });
  await uploadCollectionProofImage(
    file,
    "https://clean-bangla-backend.vercel.app/api/v1///",
  );
  await uploadMyAvatar(
    file,
    "https://clean-bangla-backend.vercel.app/api/v1/",
  );

  assert.equal(
    calledUrls.includes(
      "https://clean-bangla-backend.vercel.app/api/v1/operator/requests/upload-proof",
    ),
    true,
  );
  assert.equal(
    calledUrls.includes(
      "https://clean-bangla-backend.vercel.app/api/v1/users/me/avatar",
    ),
    true,
  );
});

test("Schedule dialog displays errors inside modal, keeps state open on failure, and clears stale errors on reopen/success", async () => {
  let isOpen = false;
  let error = "Stale error";
  let submitting = false;
  let scheduledDetails = null;
  let shouldFail = true;

  const controller = createScheduleDialogController(
    async () => {
      if (shouldFail) {
        throw new Error("Pickup already reassigned to another operator");
      }
      return { id: "req-1", requestStatus: "SCHEDULED" };
    },
    {
      onOpenChange: (next) => {
        isOpen = next;
      },
      onErrorChange: (msg) => {
        error = msg;
      },
      onSubmittingChange: (busy) => {
        submitting = busy;
      },
      onScheduled: (updated) => {
        scheduledDetails = updated;
      },
    },
  );

  controller.open();
  assert.equal(isOpen, true);
  assert.equal(error, null);

  // Client-side past date check keeps dialog open and writes error inside dialog
  const pastOk = await controller.submit({
    requestId: "req-1",
    scheduledDate: "2026-01-01",
    todayDate: "2026-12-27",
    scheduledTime: "09:00 AM - 12:00 PM",
    note: "Call on arrival",
  });
  assert.equal(pastOk, false);
  assert.equal(isOpen, true);
  assert.equal(error, "Scheduled date cannot be in the past.");

  // Server failure keeps dialog open and shows API error inside dialog
  const failOk = await controller.submit({
    requestId: "req-1",
    scheduledDate: "2026-12-28",
    todayDate: "2026-12-27",
    scheduledTime: "09:00 AM - 12:00 PM",
    note: "Call on arrival",
  });
  assert.equal(failOk, false);
  assert.equal(isOpen, true);
  assert.equal(submitting, false);
  assert.equal(error, "Pickup already reassigned to another operator");

  // Retry succeeds, closes dialog cleanly, and clears error
  shouldFail = false;
  const successOk = await controller.submit({
    requestId: "req-1",
    scheduledDate: "2026-12-28",
    todayDate: "2026-12-27",
    scheduledTime: "09:00 AM - 12:00 PM",
    note: "Call on arrival",
  });
  assert.equal(successOk, true);
  assert.equal(isOpen, false);
  assert.equal(error, null);
  assert.equal(scheduledDetails.requestStatus, "SCHEDULED");
});

test("Collection weight validation, 2-decimal precision totals, and duplicate confirmation prevention", async () => {
  const wasteItems = [
    { categoryId: "c1", categoryName: "Plastic", pricePerKg: 33.33 },
    { categoryId: "c2", categoryName: "Glass", pricePerKg: 15.5 },
  ];

  // Matches backend rounding: 1.254 -> 1.25 kg (*33.33 = 41.6625 -> 41.66), 2.75 kg (*15.5 = 42.625 -> 42.63)
  const preview = calculateCollectionPreviewTotals(wasteItems, {
    c1: "1.254",
    c2: "2.75",
  });
  assert.equal(preview.items[0].actualWeight, 1.25);
  assert.equal(preview.items[0].feePreview, 41.66);
  assert.equal(preview.items[1].actualWeight, 2.75);
  assert.equal(preview.items[1].feePreview, 42.63);
  assert.equal(preview.totalWeight, 4);
  assert.equal(preview.totalFee, 84.29);

  const invalid = parseCollectionWeights(wasteItems, { c1: "-1", c2: "2" });
  assert.equal(invalid.ok, false);

  const valid = parseCollectionWeights(wasteItems, { c1: "1.25", c2: "2.75" });
  assert.equal(valid.ok, true);

  let resolveSubmit;
  let submitCount = 0;
  const coordinator = createCollectionSubmissionCoordinator(
    () =>
      new Promise((resolve) => {
        submitCount += 1;
        resolveSubmit = resolve;
      }),
  );

  const first = coordinator.confirmAndSubmit("req-1", {
    wasteItems: valid.wasteItems,
  });
  const duplicate = await coordinator.confirmAndSubmit("req-1", {
    wasteItems: valid.wasteItems,
  });
  assert.equal(duplicate, "ignored_duplicate");
  assert.equal(submitCount, 1);

  resolveSubmit();
  assert.equal(await first, "submitted");
  assert.equal(coordinator.isInFlight(), false);
});

test("Operator requests filters include CANCELLED & paymentStatus, reset page to 1, and debounce search safely", async (t) => {
  assert.equal(OPERATOR_REQUEST_STATUS_OPTIONS.includes("CANCELLED"), true);
  assert.deepEqual(OPERATOR_PAYMENT_STATUS_OPTIONS, [
    "ALL",
    "UNPAID",
    "PENDING",
    "PAID",
    "FAILED",
  ]);

  let state = { ...INITIAL_OPERATOR_REQUEST_FILTERS, page: 3 };
  state = applyOperatorFilterChange(state, {
    requestStatus: "CANCELLED",
  });
  assert.equal(state.page, 1);

  state = { ...state, page: 4 };
  state = applyOperatorFilterChange(state, {
    paymentStatus: "UNPAID",
  });
  assert.equal(state.page, 1);

  state = { ...state, page: 2 };
  state = applyOperatorFilterChange(state, {
    sortBy: "createdAt",
    sortOrder: "desc",
  });
  assert.equal(state.page, 1);

  const query = buildOperatorRequestsQuery(state, 10);
  assert.deepEqual(query, {
    search: undefined,
    requestStatus: "CANCELLED",
    paymentStatus: "UNPAID",
    sortBy: "createdAt",
    sortOrder: "desc",
    page: 1,
    limit: 10,
  });

  // Verify service forwards CANCELLED + paymentStatus and preserves meta
  const originalFetch = globalThis.fetch;
  const requestedUrls = [];
  globalThis.fetch = async (url) => {
    const target = String(url);
    requestedUrls.push(target);
    if (target === "/api/auth/token") {
      return new Response(JSON.stringify({ token: "jwt" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(
      JSON.stringify({
        success: true,
        data: [],
        meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });

  await listOperatorRequests(query);
  const reqUrl = new URL(
    requestedUrls.find((u) => u.includes("/operator/requests")),
  );
  assert.equal(reqUrl.searchParams.get("requestStatus"), "CANCELLED");
  assert.equal(reqUrl.searchParams.get("paymentStatus"), "UNPAID");

  // Verify 300ms search debounce & stale-response guard
  assert.equal(SEARCH_DEBOUNCE_MS, 300);
  const timers = createFakeTimers();
  const resolvers = new Map();
  let items = [];

  const controller = createPaginatedListController(
    (q) =>
      new Promise((resolve) => {
        resolvers.set(q.page, resolve);
      }),
    "Load failed",
    {
      onLoadingChange: () => {},
      onErrorChange: () => {},
      onDataChange: (nextItems) => {
        items = nextItems;
      },
    },
    { setTimer: timers.setTimer, clearTimer: timers.clearTimer },
  );

  controller.scheduleFetch({ search: "W", page: 1 });
  controller.scheduleFetch({ search: "WST", page: 1 });
  assert.deepEqual(timers.pendingDelays(), [300]);
  timers.flushNext();
  await flushMicrotasks();

  controller.scheduleFetch({ search: "WST", page: 2 }, true);
  assert.deepEqual(timers.pendingDelays(), [0]);
  timers.flushNext();
  await flushMicrotasks();

  resolvers.get(2)({
    data: [{ id: "page-2-fresh" }],
    meta: { page: 2, limit: 10, total: 20, totalPages: 2 },
  });
  await flushMicrotasks();

  resolvers.get(1)({
    data: [{ id: "page-1-stale" }],
    meta: { page: 1, limit: 10, total: 20, totalPages: 2 },
  });
  await flushMicrotasks();

  assert.deepEqual(items, [{ id: "page-2-fresh" }]);
  controller.dispose();
});

test("Recycling pagination steps back cleanly after last item completion and preserves per-request locks", async () => {
  const stepBack = resolvePaginationAfterDelete(1, {
    page: 2,
    limit: 10,
    total: 11,
    totalPages: 2,
  });
  assert.equal(stepBack.shouldStepBack, true);
  assert.equal(stepBack.nextPage, 1);
  assert.deepEqual(stepBack.nextMeta, {
    page: 1,
    limit: 10,
    total: 10,
    totalPages: 1,
  });

  const locks = {};
  const controller = createOperatorRecyclingController(
    async (reqId) => ({ id: reqId, requestNumber: "WST-1", requestStatus: "COMPLETED" }),
    {
      onLockChange: (reqId, catId) => {
        if (catId === null) delete locks[reqId];
        else locks[reqId] = catId;
      },
      onRequestUpdated: () => {},
      onErrorChange: () => {},
      onSuccessChange: () => {},
    },
  );

  const res = await controller.submitCategory({
    request: { id: "req-1", requestNumber: "WST-1" },
    categoryId: "cat-1",
    actualWeight: 5,
    form: {
      recyclableWeight: "4",
      nonRecyclableWeight: "1",
      recyclingCenter: "",
      processingNotes: "",
    },
  });
  assert.equal(res.status, "success");
  assert.deepEqual(locks, {});
  controller.dispose();
});

test("Dashboard loading and error states avoid misleading 0s and recover cleanly on retry", async () => {
  const loadingCards = buildOperatorStatCards(null, true);
  assert.equal(loadingCards[0].value, "Loading...");
  assert.equal(
    loadingCards.find((c) => c.label === "Paid (To Process)")?.href,
    "/operator/recycling",
  );

  const errorCards = buildOperatorStatCards(null, false);
  assert.equal(errorCards[0].value, "Unavailable");
  assert.equal(errorCards[0].isUnavailable, true);
  assert.equal(
    errorCards.find((c) => c.label === "Collected Weight")?.value,
    "Unavailable",
  );

  let shouldFail = true;
  let loading = false;
  let error = null;
  let stats = null;

  const controller = createOperatorDashboardController(
    async () => {
      if (shouldFail) throw new Error("Analytics outage");
      return {
        totalAssigned: 4,
        approved: 1,
        scheduled: 1,
        collected: 0,
        collectedRequests: 2,
        awaitingPayment: 0,
        paidAwaitingProcessing: 1,
        pendingRequests: 2,
        completed: 1,
        totalCollectedWeight: 12.5,
        totalRecyclableWeight: 10,
        totalNonRecyclableWeight: 2.5,
        requestsByStatus: [],
        wasteCategoryDistribution: [
          {
            categoryName: "Plastic",
            collectedWeight: 8,
            recyclableWeight: 6,
            nonRecyclableWeight: 2,
            itemCount: 2,
          },
        ],
      };
    },
    async () => ({ data: [], meta: { page: 1, limit: 5, total: 0, totalPages: 1 } }),
    {
      onLoadingChange: (v) => {
        loading = v;
      },
      onErrorChange: (msg) => {
        error = msg;
      },
      onDataLoaded: (s) => {
        stats = s;
      },
    },
  );

  const ok1 = await controller.load();
  assert.equal(ok1, false);
  assert.equal(loading, false);
  assert.equal(error, "Analytics outage");
  assert.equal(stats, null);

  shouldFail = false;
  const ok2 = await controller.load();
  assert.equal(ok2, true);
  assert.equal(loading, false);
  assert.equal(error, null);
  assert.equal(stats.totalAssigned, 4);
  assert.equal(stats.wasteCategoryDistribution.length, 1);

  const loadedCards = buildOperatorStatCards(stats, false);
  assert.equal(loadedCards.length, 10);
  assert.equal(
    loadedCards.find((c) => c.label === "Collected Requests")?.value,
    "2",
  );
  controller.dispose();
});
