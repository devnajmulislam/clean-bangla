import assert from "node:assert/strict";
import test from "node:test";
import {
  applyMyPaymentsFilterChange,
  buildMyPaymentsQuery,
  createPaymentDetailsModalController,
  CUSTOMER_PAYMENT_RECORD_STATUS_OPTIONS,
  INITIAL_MY_PAYMENTS_FILTERS,
  resolvePaymentDisplayInfo,
} from "../src/lib/customer-payments.ts";
import {
  applyCustomerRequestsFilterChange,
  buildCustomerRequestsQuery,
  CUSTOMER_PAYMENT_STATUS_OPTIONS,
  CUSTOMER_REQUEST_STATUS_OPTIONS,
  INITIAL_CUSTOMER_REQUESTS_FILTERS,
  resolveCustomerRequestRowPricing,
} from "../src/lib/customer-requests-list.ts";
import {
  createPaginatedListController,
  SEARCH_DEBOUNCE_MS,
} from "../src/lib/paginated-list.ts";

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
    pendingCount: () => tasks.size,
  };
}

async function flushMicrotasks() {
  for (let i = 0; i < 12; i += 1) {
    await Promise.resolve();
  }
}

test("My Requests supports all 9 workflow statuses, payment statuses, and resets pagination on filter/sort", () => {
  const requestValues = CUSTOMER_REQUEST_STATUS_OPTIONS.map((o) => o.value);
  for (const required of [
    "ALL",
    "REQUESTED",
    "APPROVED",
    "SCHEDULED",
    "COLLECTED",
    "AWAITING_PAYMENT",
    "PAID",
    "COMPLETED",
    "REJECTED",
    "CANCELLED",
  ]) {
    assert.equal(
      requestValues.includes(required),
      true,
      `Missing request status filter ${required}`,
    );
  }

  const paymentValues = CUSTOMER_PAYMENT_STATUS_OPTIONS.map((o) => o.value);
  for (const required of ["ALL", "UNPAID", "PENDING", "PAID", "FAILED"]) {
    assert.equal(
      paymentValues.includes(required),
      true,
      `Missing payment status filter ${required}`,
    );
  }

  const page3 = { ...INITIAL_CUSTOMER_REQUESTS_FILTERS, page: 3 };

  const afterStatus = applyCustomerRequestsFilterChange(page3, {
    requestStatus: "AWAITING_PAYMENT",
  });
  assert.equal(afterStatus.page, 1);

  const afterPayment = applyCustomerRequestsFilterChange(page3, {
    paymentStatus: "FAILED",
  });
  assert.equal(afterPayment.page, 1);

  const afterSort = applyCustomerRequestsFilterChange(page3, {
    sortBy: "estimatedTotalFee",
    sortOrder: "asc",
  });
  assert.equal(afterSort.page, 1);

  const afterSearch = applyCustomerRequestsFilterChange(page3, {
    search: "  WST-202612  ",
  });
  assert.equal(afterSearch.page, 1);

  assert.deepEqual(
    buildCustomerRequestsQuery({
      ...afterSearch,
      requestStatus: "PAID",
      paymentStatus: "PAID",
      sortBy: "preferredPickupDate",
      sortOrder: "asc",
      page: 2,
    }),
    {
      search: "WST-202612",
      requestStatus: "PAID",
      paymentStatus: "PAID",
      sortBy: "preferredPickupDate",
      sortOrder: "asc",
      page: 2,
      limit: 10,
    },
  );
});

test("My Requests displays estimated fees pre-collection and actual final fees post-collection", () => {
  const preCollection = resolveCustomerRequestRowPricing({
    requestStatus: "SCHEDULED",
    estimatedTotalWeight: 5,
    estimatedTotalFee: 100,
    actualTotalWeight: 0,
    finalTotalFee: 0,
  });
  assert.equal(preCollection.collectionCompleted, false);
  assert.equal(preCollection.feeText, "৳100.00");
  assert.equal(preCollection.feeLabel, "Estimated fee");
  assert.equal(preCollection.weightText, "5 kg est.");
  assert.equal(preCollection.estimatedBaselineText, null);

  const postCollection = resolveCustomerRequestRowPricing({
    requestStatus: "AWAITING_PAYMENT",
    estimatedTotalWeight: 5,
    estimatedTotalFee: 100,
    actualTotalWeight: 6.5,
    finalTotalFee: 130,
  });
  assert.equal(postCollection.collectionCompleted, true);
  assert.equal(postCollection.feeText, "৳130.00");
  assert.equal(postCollection.feeLabel, "Final fee");
  assert.equal(postCollection.weightText, "6.5 kg actual");
  assert.equal(postCollection.estimatedBaselineText, "Est: ৳100.00 (5 kg)");

  const collectedMissingTotals = resolveCustomerRequestRowPricing({
    requestStatus: "COLLECTED",
    estimatedTotalWeight: 4,
    estimatedTotalFee: 80,
    actualTotalWeight: null,
    finalTotalFee: null,
  });
  assert.equal(collectedMissingTotals.collectionCompleted, true);
  assert.equal(collectedMissingTotals.feeText, "Final fee pending");
  assert.equal(collectedMissingTotals.weightText, "Actual weight pending");
});

test("My Payments includes INITIATED status filter and maps method, cardType, and paidAt safely", () => {
  const paymentStatuses = CUSTOMER_PAYMENT_RECORD_STATUS_OPTIONS.map(
    (o) => o.value,
  );
  for (const required of [
    "ALL",
    "PAID",
    "PENDING",
    "INITIATED",
    "FAILED",
    "CANCELLED",
  ]) {
    assert.equal(
      paymentStatuses.includes(required),
      true,
      `Missing payment record filter ${required}`,
    );
  }

  const page4 = { ...INITIAL_MY_PAYMENTS_FILTERS, page: 4 };
  const afterFilter = applyMyPaymentsFilterChange(page4, {
    status: "INITIATED",
  });
  assert.equal(afterFilter.page, 1);
  assert.deepEqual(buildMyPaymentsQuery(afterFilter, 10), {
    status: "INITIATED",
    page: 1,
    limit: 10,
  });

  const paidInfo = resolvePaymentDisplayInfo({
    id: "pay-1",
    transactionId: "TXN-1735300000000-ABCD1234",
    requestId: "req-1",
    requestNumber: "WST-202612-0010",
    customerId: "cust-1",
    amount: 250.5,
    currency: "BDT",
    status: "PAID",
    gateway: "SSLCOMMERZ",
    paymentMethod: "MOBILEBANKING",
    bankTranId: "BANK-999",
    cardType: "BKASH-BKash",
    paidAt: "2026-12-27T12:00:00.000Z",
    createdAt: "2026-12-27T11:55:00.000Z",
    updatedAt: "2026-12-27T12:00:00.000Z",
  });

  assert.equal(paidInfo.amountText, "৳250.50 BDT");
  assert.equal(paidInfo.gateway, "SSLCOMMERZ");
  assert.equal(paidInfo.paymentMethod, "MOBILEBANKING");
  assert.equal(paidInfo.cardType, "BKASH-BKash");
  assert.equal(paidInfo.bankTranId, "BANK-999");
  assert.notEqual(paidInfo.paidAtText, null);

  const initiatedInfo = resolvePaymentDisplayInfo({
    id: "pay-2",
    transactionId: "TXN-1735300000001-EFGH5678",
    requestId: "req-2",
    requestNumber: "WST-202612-0011",
    customerId: "cust-1",
    amount: 100,
    currency: "BDT",
    status: "INITIATED",
    gateway: "SSLCOMMERZ",
    paymentMethod: null,
    bankTranId: "   ",
    cardType: "",
    paidAt: null,
    createdAt: "invalid-date",
    updatedAt: "2026-12-27T11:55:00.000Z",
  });

  assert.equal(initiatedInfo.paymentMethod, null);
  assert.equal(initiatedInfo.cardType, null);
  assert.equal(initiatedInfo.bankTranId, null);
  assert.equal(initiatedInfo.paidAtText, null);
  assert.equal(initiatedInfo.createdAtText, "—");
});

test("My Requests paginated controller debounces search, clears errors on retry, and blocks stale responses", async () => {
  const timers = createFakeTimers();
  const loadingStates = [];
  const errors = [];
  const snapshots = [];

  const pendingResolvers = new Map();
  let nextShouldFail = true;

  const controller = createPaginatedListController(
    (query) => {
      if (nextShouldFail) {
        return Promise.reject(new Error("Temporary outage"));
      }
      return new Promise((resolve) => {
        pendingResolvers.set(query.requestStatus ?? "ALL", resolve);
      });
    },
    "Fallback error",
    {
      onLoadingChange: (v) => loadingStates.push(v),
      onErrorChange: (e) => errors.push(e),
      onDataChange: (data, meta) => snapshots.push({ count: data.length, meta }),
    },
    {
      debounceMs: SEARCH_DEBOUNCE_MS,
      setTimer: timers.setTimer,
      clearTimer: timers.clearTimer,
    },
  );

  // Typing search uses 300ms debounce; earlier keystroke cancelled
  controller.scheduleFetch({ search: "W", page: 1 });
  controller.scheduleFetch({ search: "WST-2026", page: 1 });
  assert.equal(timers.pendingCount(), 1);
  assert.equal(timers.flushNext(), SEARCH_DEBOUNCE_MS);
  await flushMicrotasks();

  assert.equal(errors.at(-1), "Temporary outage");
  assert.equal(loadingStates.at(-1), false);

  // Retry clears stale error before fetch and delivers result
  nextShouldFail = false;
  controller.scheduleFetch({ search: "WST-2026", requestStatus: "REQUESTED", page: 1 });
  timers.flushNext();
  await flushMicrotasks();

  // While REQUESTED is still pending, user switches filter to PAID (out-of-order test)
  controller.scheduleFetch({ search: "WST-2026", requestStatus: "PAID", page: 1 });
  timers.flushNext();
  await flushMicrotasks();

  // Resolve PAID first, then late REQUESTED
  pendingResolvers.get("PAID")({
    data: [{ id: "paid-1" }],
    meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
  });
  await flushMicrotasks();

  pendingResolvers.get("REQUESTED")({
    data: [{ id: "stale-1" }, { id: "stale-2" }],
    meta: { page: 1, limit: 10, total: 2, totalPages: 1 },
  });
  await flushMicrotasks();

  assert.equal(snapshots.length, 1);
  assert.equal(snapshots[0].count, 1);
  assert.equal(errors.includes(null), true);

  controller.dispose();
});

test("Payment Details modal loads live record, retries on error, and discards stale modal responses", async () => {
  let openState = false;
  let loadingState = false;
  let errorState = null;
  let currentPayment = null;

  const resolvers = new Map();
  let failNext = true;

  const modal = createPaymentDetailsModalController(
    (transactionId) => {
      if (failNext) {
        return Promise.reject(new Error("Gateway lookup temporarily failed"));
      }
      return new Promise((resolve) => {
        resolvers.set(transactionId, resolve);
      });
    },
    {
      onOpenChange: (v) => {
        openState = v;
      },
      onLoadingChange: (v) => {
        loadingState = v;
      },
      onErrorChange: (e) => {
        errorState = e;
      },
      onPaymentChange: (p) => {
        currentPayment = p;
      },
    },
  );

  const tx1 = {
    id: "p1",
    transactionId: "TXN-1",
    requestId: "r1",
    requestNumber: "WST-1",
    customerId: "c1",
    amount: 100,
    currency: "BDT",
    status: "PENDING",
    gateway: "SSLCOMMERZ",
    bankTranId: null,
    cardType: null,
    paidAt: null,
    createdAt: "2026-12-27T10:00:00.000Z",
    updatedAt: "2026-12-27T10:00:00.000Z",
  };

  const tx2 = {
    ...tx1,
    id: "p2",
    transactionId: "TXN-2",
    requestNumber: "WST-2",
    status: "PAID",
  };

  // Error -> Retry works cleanly
  await modal.openWithRecord(tx1);
  assert.equal(openState, true);
  assert.equal(loadingState, false);
  assert.equal(errorState, "Gateway lookup temporarily failed");

  failNext = false;
  const retryPromise = modal.retry(tx1);
  assert.equal(loadingState, true);
  assert.equal(errorState, null);

  // Rapidly switch modal to tx2 before tx1 resolves
  const tx2Promise = modal.openWithRecord(tx2);
  resolvers.get("TXN-2")({ ...tx2, cardType: "VISA-DBBL" });
  await tx2Promise;

  // Late tx1 response is discarded
  resolvers.get("TXN-1")({ ...tx1, status: "FAILED" });
  await retryPromise;

  assert.equal(currentPayment.transactionId, "TXN-2");
  assert.equal(currentPayment.cardType, "VISA-DBBL");

  modal.close();
  assert.equal(openState, false);
  assert.equal(currentPayment, null);
});
