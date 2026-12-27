import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCustomerDashboardMetrics,
  createCustomerDashboardController,
} from "../src/lib/customer-dashboard.ts";

test("renders required customer metrics from backend analytics and prevents misleading zeros on loading or error", () => {
  const loadingView = buildCustomerDashboardMetrics(null, true);
  for (const card of [...loadingView.primaryCards, ...loadingView.summaryCards]) {
    assert.equal(card.value, "Loading...");
    assert.equal(card.isUnavailable, false);
  }

  const errorView = buildCustomerDashboardMetrics(null, false);
  for (const card of [...errorView.primaryCards, ...errorView.summaryCards]) {
    assert.equal(card.value, "Unavailable");
    assert.equal(card.isUnavailable, true);
  }

  const loadedView = buildCustomerDashboardMetrics(
    {
      totalRequests: 12,
      pendingRequests: 3,
      scheduledPickups: 2,
      completedRequests: 5,
      pendingPaymentCount: 1,
      totalAmountPaid: 785.5,
      totalCollectedWeight: 24.75,
      requestsByStatus: [],
    },
    false,
  );

  const byId = Object.fromEntries(
    [...loadedView.primaryCards, ...loadedView.summaryCards].map((c) => [
      c.id,
      c,
    ]),
  );
  assert.equal(byId.pendingRequests.value, "3");
  assert.equal(byId.scheduledPickups.value, "2");
  assert.equal(byId.pendingPayment.value, "1");
  assert.equal(byId.completed.value, "5");
  assert.equal(byId.totalRequests.value, "12");
  assert.equal(byId.totalAmountPaid.value, "৳785.50");
  assert.equal(byId.collectedWeight.value, "24.75 kg");
});

test("dashboard controller reports notification failures separately and recovers on retry without stale overwrites", async () => {
  let analyticsState = null;
  let errorState = null;
  let loadingState = false;
  let requestsState = [];
  let requestsErrorState = null;
  let notificationsState = [];
  let notificationsLoadingState = false;
  let notificationsErrorState = null;

  let failNotif = true;
  let failAnalytics = false;
  let resolveSlowAnalytics;
  let slowMode = false;

  const controller = createCustomerDashboardController(
    {
      fetchAnalytics: () => {
        if (failAnalytics) {
          return Promise.reject(new Error("Analytics unavailable"));
        }
        if (slowMode) {
          return new Promise((resolve) => {
            resolveSlowAnalytics = resolve;
          });
        }
        return Promise.resolve({
          totalRequests: 4,
          pendingRequests: 1,
          scheduledPickups: 1,
          completedRequests: 2,
          pendingPaymentCount: 0,
          totalAmountPaid: 320,
          totalCollectedWeight: 10.5,
          requestsByStatus: [],
        });
      },
      fetchRecentRequests: () =>
        Promise.resolve({
          success: true,
          message: "ok",
          meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
          data: [{ id: "req-1", requestNumber: "WST-202612-0001" }],
        }),
      fetchNotifications: () => {
        if (failNotif) {
          return Promise.reject(new Error("Notifications service down"));
        }
        return Promise.resolve({
          data: [{ id: "n-1", title: "Pickup Approved", message: "Ready" }],
        });
      },
    },
    {
      onLoadingChange: (v) => {
        loadingState = v;
      },
      onErrorChange: (e) => {
        errorState = e;
      },
      onAnalyticsChange: (a) => {
        analyticsState = a;
      },
      onRecentRequestsChange: (r) => {
        requestsState = r;
      },
      onRecentRequestsErrorChange: (e) => {
        requestsErrorState = e;
      },
      onNotificationsChange: (n) => {
        notificationsState = n;
      },
      onNotificationsLoadingChange: (v) => {
        notificationsLoadingState = v;
      },
      onNotificationsErrorChange: (e) => {
        notificationsErrorState = e;
      },
    },
  );

  // Analytics succeed while notifications fail -> notificationsError is populated explicitly
  const ok = await controller.loadAll();
  assert.equal(ok, true);
  assert.equal(loadingState, false);
  assert.equal(errorState, null);
  assert.equal(analyticsState?.totalAmountPaid, 320);
  assert.equal(requestsState.length, 1);
  assert.equal(requestsErrorState, null);
  assert.equal(notificationsLoadingState, false);
  assert.equal(notificationsErrorState, "Notifications service down");
  assert.equal(notificationsState.length, 0);

  // Independent notification retry recovers cleanly
  failNotif = false;
  const retriedNotif = await controller.retryNotifications();
  assert.equal(retriedNotif, true);
  assert.equal(notificationsErrorState, null);
  assert.equal(notificationsState.length, 1);

  // Full analytics outage -> analytics becomes null (never misleading 0), error surfaces, then retry recovers
  failAnalytics = true;
  const failedAll = await controller.loadAll();
  assert.equal(failedAll, false);
  assert.equal(analyticsState, null);
  assert.equal(errorState, "Analytics unavailable");

  failAnalytics = false;
  slowMode = true;
  const slowLoad = controller.loadAll();
  slowMode = false;
  await controller.loadAll();

  // Late resolution from superseded slow call must not overwrite newer analytics
  resolveSlowAnalytics({
    totalRequests: 999,
    pendingRequests: 999,
    scheduledPickups: 999,
    completedRequests: 999,
    pendingPaymentCount: 999,
    totalAmountPaid: 999,
    totalCollectedWeight: 999,
    requestsByStatus: [],
  });
  await slowLoad;

  assert.equal(analyticsState?.totalRequests, 4);
  controller.dispose();
});
