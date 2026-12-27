import assert from "node:assert/strict";
import test from "node:test";
import {
  derivePaymentResultState,
  getPaymentResultDisplayCopy,
} from "../src/lib/payment-result.ts";

test("never trusts URL query status=success without backend proof", () => {
  assert.equal(
    derivePaymentResultState({
      payment: null,
      lookupFailed: false,
      hasTranId: false,
      queryStatus: "success",
    }),
    "UNVERIFIED",
  );

  assert.equal(
    derivePaymentResultState({
      payment: null,
      lookupFailed: true,
      hasTranId: true,
      queryStatus: "failed",
    }),
    "UNVERIFIED",
  );
});

test("maps backend INITIATED safely to PENDING and verified terminal states accurately", () => {
  assert.equal(
    derivePaymentResultState({
      payment: { status: "INITIATED" },
      lookupFailed: false,
      hasTranId: true,
      queryStatus: "success",
    }),
    "PENDING",
  );

  assert.equal(
    derivePaymentResultState({
      payment: { status: "PAID" },
      lookupFailed: false,
      hasTranId: true,
      queryStatus: "pending",
    }),
    "PAID",
  );

  assert.equal(
    derivePaymentResultState({
      payment: { status: "CANCELLED" },
      lookupFailed: false,
      hasTranId: true,
      queryStatus: "cancelled",
    }),
    "CANCELLED",
  );

  assert.equal(
    derivePaymentResultState({
      payment: { status: "FAILED" },
      lookupFailed: false,
      hasTranId: true,
      queryStatus: "failed",
    }),
    "FAILED",
  );
});

test("provides conservative display copy when payment verification is unconfirmed", () => {
  const unverified = getPaymentResultDisplayCopy("UNVERIFIED", false);
  assert.equal(unverified.badgeLabel, "UNVERIFIED");
  assert.match(unverified.description, /do not initiate another payment/i);

  const paid = getPaymentResultDisplayCopy("PAID", true);
  assert.equal(paid.badgeLabel, "PAID");
  assert.match(paid.description, /verified by our server/i);
});
