import assert from "node:assert/strict";
import test from "node:test";
import {
  applyProcessedRequestToList,
  buildRecyclingFormsForRequests,
  createOperatorRecyclingController,
  getRecyclingFormKey,
  isCategoryProcessing,
  isRequestProcessing,
  reconcileRecyclingFormsAfterUpdate,
  updateRecyclingFormField,
} from "../src/lib/operator-recycling.ts";

function makeRequest(id, requestNumber, items) {
  return {
    id,
    requestNumber,
    customerId: "cust-1",
    customer: {
      id: "cust-1",
      name: "Test Customer",
      email: "customer@example.com",
      phone: null,
    },
    assignedOperatorId: "op-1",
    wasteItems: items.map((item) => ({
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      categoryImage: "https://example.com/cat.png",
      estimatedWeight: item.actualWeight,
      pricePerKg: 20,
      estimatedFee: item.actualWeight * 20,
      actualWeight: item.actualWeight,
      finalFee: item.actualWeight * 20,
      recyclableWeight: item.recyclableWeight ?? null,
      nonRecyclableWeight: item.nonRecyclableWeight ?? null,
      processingStatus: item.processingStatus ?? "PENDING",
      processingNotes: item.processingNotes ?? null,
      recyclingCenter: item.recyclingCenter ?? null,
      processedAt: null,
    })),
    pickupAddress: {
      addressDetails: "House 1",
      city: "Dhaka",
      district: "Dhaka",
      serviceAreaId: "area-1",
      serviceAreaName: "Mirpur",
    },
    preferredPickupDate: "2026-12-30T00:00:00.000Z",
    preferredPickupTime: "09:00 AM - 12:00 PM",
    specialInstructions: null,
    description: null,
    wasteImage: null,
    estimatedTotalWeight: 10,
    estimatedTotalFee: 200,
    actualTotalWeight: 10,
    finalTotalFee: 200,
    collectionProofImage: null,
    collectionNotes: null,
    collectionDate: "2026-12-27T00:00:00.000Z",
    rejectionReason: null,
    requestStatus: "PAID",
    paymentStatus: "PAID",
    createdAt: "2026-12-26T00:00:00.000Z",
    updatedAt: "2026-12-27T00:00:00.000Z",
  };
}

function createHarness(processRequest) {
  const req1 = makeRequest("req-1", "WST-202612-0001", [
    { categoryId: "cat-a", categoryName: "Plastic", actualWeight: 6 },
    { categoryId: "cat-b", categoryName: "Metal", actualWeight: 4 },
  ]);
  const req2 = makeRequest("req-2", "WST-202612-0002", [
    { categoryId: "cat-x", categoryName: "Paper", actualWeight: 8 },
  ]);

  let requests = [req1, req2];
  let forms = buildRecyclingFormsForRequests(requests, {});
  let processingByRequest = {};
  let errorMessage = null;
  let successMessage = null;

  const controller = createOperatorRecyclingController(processRequest, {
    onLockChange: (requestId, categoryId) => {
      if (categoryId === null) {
        const next = { ...processingByRequest };
        delete next[requestId];
        processingByRequest = next;
      } else {
        processingByRequest = {
          ...processingByRequest,
          [requestId]: categoryId,
        };
      }
    },
    onRequestUpdated: (updated) => {
      requests = applyProcessedRequestToList(requests, updated);
      forms = reconcileRecyclingFormsAfterUpdate(forms, updated);
    },
    onErrorChange: (msg) => {
      errorMessage = msg;
    },
    onSuccessChange: (msg) => {
      successMessage = msg;
    },
  });

  return {
    controller,
    getRequests: () => requests,
    getForms: () => forms,
    setFormField: (reqId, catId, field, value) => {
      forms = updateRecyclingFormField(
        forms,
        getRecyclingFormKey(reqId, catId),
        field,
        value,
      );
    },
    getProcessingByRequest: () => processingByRequest,
    getError: () => errorMessage,
    getSuccess: () => successMessage,
  };
}

test("processing one category disables sibling categories of same request while leaving other requests enabled", async () => {
  const pending = new Map();
  const apiCalls = [];

  const harness = createHarness(
    (requestId, payload) =>
      new Promise((resolve) => {
        apiCalls.push({ requestId, payload });
        pending.set(requestId, resolve);
      }),
  );

  const req1 = harness.getRequests()[0];
  const req2 = harness.getRequests()[1];

  const firstPromise = harness.controller.submitCategory({
    request: req1,
    categoryId: "cat-a",
    actualWeight: 6,
    form: harness.getForms()["req-1:cat-a"],
  });

  // Both categories on req-1 must see request lock active; req-2 must stay unlocked
  assert.equal(isRequestProcessing(harness.getProcessingByRequest(), "req-1"), true);
  assert.equal(
    isCategoryProcessing(harness.getProcessingByRequest(), "req-1", "cat-a"),
    true,
  );
  assert.equal(
    isCategoryProcessing(harness.getProcessingByRequest(), "req-1", "cat-b"),
    false,
  );
  assert.equal(isRequestProcessing(harness.getProcessingByRequest(), "req-2"), false);

  // Sibling category on req-1 must be blocked from starting concurrently
  const siblingAttempt = await harness.controller.submitCategory({
    request: req1,
    categoryId: "cat-b",
    actualWeight: 4,
    form: harness.getForms()["req-1:cat-b"],
  });
  assert.equal(siblingAttempt.status, "ignored_in_flight");
  assert.equal(apiCalls.length, 1);

  // Independent request req-2 remains usable and can submit and resolve independently
  const req2Promise = harness.controller.submitCategory({
    request: req2,
    categoryId: "cat-x",
    actualWeight: 8,
    form: harness.getForms()["req-2:cat-x"],
  });
  assert.equal(apiCalls.length, 2);
  assert.equal(isRequestProcessing(harness.getProcessingByRequest(), "req-2"), true);

  pending.get("req-2")({
    ...req2,
    requestStatus: "COMPLETED",
    statusHistory: [],
  });
  const req2Result = await req2Promise;
  assert.equal(req2Result.status, "success");
  assert.equal(isRequestProcessing(harness.getProcessingByRequest(), "req-2"), false);
  assert.equal(isRequestProcessing(harness.getProcessingByRequest(), "req-1"), true);

  pending.get("req-1")({
    ...req1,
    wasteItems: req1.wasteItems.map((w) =>
      w.categoryId === "cat-a"
        ? { ...w, processingStatus: "PROCESSED", recyclableWeight: 6, nonRecyclableWeight: 0 }
        : w,
    ),
    statusHistory: [],
  });
  const firstResult = await firstPromise;
  assert.equal(firstResult.status, "success");
  assert.equal(isRequestProcessing(harness.getProcessingByRequest(), "req-1"), false);
  harness.controller.dispose();
});

test("duplicate submission on same category and request is prevented", async () => {
  let resolveCall;
  let calls = 0;

  const harness = createHarness(
    () =>
      new Promise((resolve) => {
        calls += 1;
        resolveCall = resolve;
      }),
  );

  const req1 = harness.getRequests()[0];
  const p1 = harness.controller.submitCategory({
    request: req1,
    categoryId: "cat-a",
    actualWeight: 6,
    form: harness.getForms()["req-1:cat-a"],
  });
  const p2 = await harness.controller.submitCategory({
    request: req1,
    categoryId: "cat-a",
    actualWeight: 6,
    form: harness.getForms()["req-1:cat-a"],
  });

  assert.equal(p2.status, "ignored_in_flight");
  assert.equal(calls, 1);

  resolveCall({ ...req1, statusHistory: [] });
  await p1;
  harness.controller.dispose();
});

test("buttons re-enable after API failure and preserve user input for retry", async () => {
  let failNext = true;

  const harness = createHarness(async () => {
    if (failNext) {
      throw new Error("Category already processed concurrently");
    }
    return {
      ...harness.getRequests()[0],
      requestStatus: "PAID",
      wasteItems: harness.getRequests()[0].wasteItems.map((w) =>
        w.categoryId === "cat-a"
          ? { ...w, processingStatus: "PROCESSED", recyclableWeight: 5, nonRecyclableWeight: 1 }
          : w,
      ),
      statusHistory: [],
    };
  });

  harness.setFormField("req-1", "cat-a", "recyclableWeight", "5");
  harness.setFormField("req-1", "cat-a", "nonRecyclableWeight", "1");

  const failResult = await harness.controller.submitCategory({
    request: harness.getRequests()[0],
    categoryId: "cat-a",
    actualWeight: 6,
    form: harness.getForms()["req-1:cat-a"],
  });

  assert.equal(failResult.status, "error");
  assert.equal(harness.getError(), "Category already processed concurrently");
  assert.equal(isRequestProcessing(harness.getProcessingByRequest(), "req-1"), false);
  assert.equal(harness.controller.isRequestInFlight("req-1"), false);
  assert.equal(harness.getForms()["req-1:cat-a"].recyclableWeight, "5");

  failNext = false;
  const retryResult = await harness.controller.submitCategory({
    request: harness.getRequests()[0],
    categoryId: "cat-a",
    actualWeight: 6,
    form: harness.getForms()["req-1:cat-a"],
  });
  assert.equal(retryResult.status, "success");
  assert.equal(harness.getError(), null);
  assert.equal(isRequestProcessing(harness.getProcessingByRequest(), "req-1"), false);
  harness.controller.dispose();
});

test("successful processing updates affected request while preserving sibling and other request inputs", async () => {
  let callIndex = 0;

  const harness = createHarness(async (requestId) => {
    callIndex += 1;
    const currentReq1 = harness.getRequests().find((r) => r.id === requestId);
    if (callIndex === 1) {
      return {
        ...currentReq1,
        requestStatus: "PAID",
        wasteItems: currentReq1.wasteItems.map((w) =>
          w.categoryId === "cat-a"
            ? {
                ...w,
                processingStatus: "PROCESSED",
                recyclableWeight: 6,
                nonRecyclableWeight: 0,
              }
            : w,
        ),
        statusHistory: [],
      };
    }

    return {
      ...currentReq1,
      requestStatus: "COMPLETED",
      wasteItems: currentReq1.wasteItems.map((w) => ({
        ...w,
        processingStatus: "PROCESSED",
      })),
      statusHistory: [],
    };
  });

  // Operator typed inputs into sibling cat-b and unrelated req-2:cat-x before submitting cat-a
  harness.setFormField("req-1", "cat-b", "recyclingCenter", "Chattogram Sorting Hub");
  harness.setFormField("req-1", "cat-b", "recyclableWeight", "3");
  harness.setFormField("req-1", "cat-b", "nonRecyclableWeight", "1");
  harness.setFormField("req-2", "cat-x", "processingNotes", "Keep dry");

  await harness.controller.submitCategory({
    request: harness.getRequests()[0],
    categoryId: "cat-a",
    actualWeight: 6,
    form: harness.getForms()["req-1:cat-a"],
  });

  assert.equal(harness.getRequests().length, 2);
  assert.equal(
    harness.getRequests()[0].wasteItems[0].processingStatus,
    "PROCESSED",
  );
  assert.equal(
    harness.getRequests()[0].wasteItems[1].processingStatus,
    "PENDING",
  );
  assert.equal(
    harness.getForms()["req-1:cat-b"].recyclingCenter,
    "Chattogram Sorting Hub",
  );
  assert.equal(harness.getForms()["req-2:cat-x"].processingNotes, "Keep dry");

  // Completing the remaining category removes req-1 and cleans up req-1 form keys while keeping req-2 intact
  await harness.controller.submitCategory({
    request: harness.getRequests()[0],
    categoryId: "cat-b",
    actualWeight: 4,
    form: harness.getForms()["req-1:cat-b"],
  });

  assert.equal(harness.getRequests().length, 1);
  assert.equal(harness.getRequests()[0].id, "req-2");
  assert.equal(harness.getForms()["req-1:cat-a"], undefined);
  assert.equal(harness.getForms()["req-1:cat-b"], undefined);
  assert.equal(harness.getForms()["req-2:cat-x"].processingNotes, "Keep dry");
  assert.match(harness.getSuccess() ?? "", /COMPLETED/);
  harness.controller.dispose();
});
