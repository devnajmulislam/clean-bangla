import assert from "node:assert/strict";
import test from "node:test";
import {
  formatValidDateTime,
  getValidProofImageUrl,
  getVisibleRejectionReason,
  resolveAssignedOperatorView,
  resolveRequestSummaryMetrics,
  resolveWasteItemPricingView,
} from "../src/lib/customer-request-details.ts";

test("shows actual weight and final fee labels only after collection completion", () => {
  const pendingMetrics = resolveRequestSummaryMetrics({
    requestStatus: "SCHEDULED",
    estimatedTotalWeight: 5,
    estimatedTotalFee: 100,
    actualTotalWeight: 0,
    finalTotalFee: 0,
  });

  assert.equal(pendingMetrics.collectionCompleted, false);
  assert.equal(pendingMetrics.primaryWeightLabel, "Estimated Total Weight");
  assert.equal(pendingMetrics.primaryWeightValue, 5);
  assert.equal(pendingMetrics.primaryFeeLabel, "Estimated Total Fee");
  assert.equal(pendingMetrics.primaryFeeValue, 100);
  assert.equal(pendingMetrics.actualWeightText, null);
  assert.equal(pendingMetrics.finalFeeText, null);

  for (const status of [
    "COLLECTED",
    "AWAITING_PAYMENT",
    "PAID",
    "COMPLETED",
  ]) {
    const collectedMetrics = resolveRequestSummaryMetrics({
      requestStatus: status,
      estimatedTotalWeight: 5,
      estimatedTotalFee: 100,
      actualTotalWeight: 6.25,
      finalTotalFee: 125,
    });

    assert.equal(collectedMetrics.collectionCompleted, true);
    assert.equal(collectedMetrics.primaryWeightLabel, "Actual Total Weight");
    assert.equal(collectedMetrics.primaryWeightValue, 6.25);
    assert.equal(collectedMetrics.primaryFeeLabel, "Final Total Fee");
    assert.equal(collectedMetrics.primaryFeeValue, 125);
    assert.equal(collectedMetrics.actualWeightText, "6.25 kg");
    assert.equal(collectedMetrics.finalFeeText, "৳125.00");
  }
});

test("does not synthesize misleading zero totals when actual values are null", () => {
  const collectedMissingMetrics = resolveRequestSummaryMetrics({
    requestStatus: "COLLECTED",
    estimatedTotalWeight: 4,
    estimatedTotalFee: 80,
    actualTotalWeight: null,
    finalTotalFee: null,
  });

  assert.equal(collectedMissingMetrics.collectionCompleted, true);
  assert.equal(collectedMissingMetrics.actualWeightText, null);
  assert.equal(collectedMissingMetrics.finalFeeText, null);
  assert.equal(collectedMissingMetrics.primaryWeightValue, 4);
  assert.equal(collectedMissingMetrics.primaryFeeValue, 80);
  assert.equal(collectedMissingMetrics.hasMissingActualTotals, true);

  const missingItemPricing = resolveWasteItemPricingView(
    {
      categoryId: "cat-1",
      categoryName: "Paper",
      categoryImage: "https://example.com/paper.png",
      estimatedWeight: 4,
      pricePerKg: 20,
      estimatedFee: 80,
      actualWeight: null,
      finalFee: null,
      recyclableWeight: null,
      nonRecyclableWeight: null,
      processingStatus: "PENDING",
      processingNotes: null,
      recyclingCenter: null,
      processedAt: null,
    },
    true,
  );

  assert.equal(missingItemPricing.actualWeightLine, null);
  assert.equal(missingItemPricing.feeLabel, "Estimated fee");
  assert.equal(missingItemPricing.feeAmountText, "৳80.00");
  assert.equal(missingItemPricing.estimatedFeeHintText, null);

  const collectedItemPricing = resolveWasteItemPricingView(
    {
      categoryId: "cat-1",
      categoryName: "Paper",
      categoryImage: "https://example.com/paper.png",
      estimatedWeight: 4,
      pricePerKg: 20,
      estimatedFee: 80,
      actualWeight: 5.5,
      finalFee: 110,
      recyclableWeight: null,
      nonRecyclableWeight: null,
      processingStatus: "PENDING",
      processingNotes: null,
      recyclingCenter: null,
      processedAt: null,
    },
    true,
  );

  assert.equal(
    collectedItemPricing.actualWeightLine,
    "Actual collected: 5.5 kg",
  );
  assert.equal(collectedItemPricing.feeLabel, "Final fee");
  assert.equal(collectedItemPricing.feeAmountText, "৳110.00");
  assert.equal(collectedItemPricing.estimatedFeeHintText, "Est: ৳80.00");
});

test("resolves operator contact only when assigned and available", () => {
  assert.equal(resolveAssignedOperatorView({ assignedOperator: null }), null);
  assert.equal(
    resolveAssignedOperatorView({ assignedOperator: undefined }),
    null,
  );
  assert.equal(
    resolveAssignedOperatorView({
      assignedOperator: { id: "op-1", name: "   ", phone: "+8801711111111" },
    }),
    null,
  );

  assert.deepEqual(
    resolveAssignedOperatorView({
      assignedOperator: { id: "op-1", name: " Tariq ", phone: "  " },
    }),
    { name: "Tariq", phone: null },
  );

  assert.deepEqual(
    resolveAssignedOperatorView({
      assignedOperator: {
        id: "op-1",
        name: "Tariq Hasan",
        phone: " +8801711111111 ",
      },
    }),
    { name: "Tariq Hasan", phone: "+8801711111111" },
  );
});

test("validates proof image URL and collection dates safely", () => {
  assert.equal(
    getValidProofImageUrl(" https://res.cloudinary.com/demo/proof.jpg "),
    "https://res.cloudinary.com/demo/proof.jpg",
  );
  assert.equal(
    getValidProofImageUrl("http://localhost:5000/proof.png"),
    "http://localhost:5000/proof.png",
  );
  assert.equal(getValidProofImageUrl("javascript:alert(1)"), null);
  assert.equal(getValidProofImageUrl("not-a-valid-url"), null);
  assert.equal(getValidProofImageUrl("   "), null);
  assert.equal(getValidProofImageUrl(null), null);

  assert.equal(formatValidDateTime("not-a-date"), null);
  assert.equal(formatValidDateTime("   "), null);
  assert.equal(typeof formatValidDateTime("2026-12-28T11:30:00.000Z"), "string");
});

test("shows rejection reason only when status is REJECTED", () => {
  assert.equal(
    getVisibleRejectionReason({
      requestStatus: "REQUESTED",
      rejectionReason: "Stale note",
    }),
    null,
  );
  assert.equal(
    getVisibleRejectionReason({
      requestStatus: "CANCELLED",
      rejectionReason: "Stale note",
    }),
    null,
  );
  assert.equal(
    getVisibleRejectionReason({
      requestStatus: "REJECTED",
      rejectionReason: "  Unsafe pickup zone.  ",
    }),
    "Unsafe pickup zone.",
  );
  assert.equal(
    getVisibleRejectionReason({
      requestStatus: "REJECTED",
      rejectionReason: "   ",
    }),
    "This pickup request was rejected. No additional reason was provided.",
  );
});
