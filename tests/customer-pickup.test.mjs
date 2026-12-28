import assert from "node:assert/strict";
import test from "node:test";
import {
  applyWasteImageUrlChange,
  createPickupSubmissionCoordinator,
  resetFileInputElement,
  resolveWasteImageSubmissionPayload,
  validatePickupImageUrl,
  validateWasteWeightInput,
} from "../src/lib/customer-pickup.ts";
import {
  MAX_UPLOAD_IMAGE_SIZE_BYTES,
  validateImageFile,
} from "../src/lib/image-validation.ts";
import { createCollectionRequest } from "../src/services/collectionRequest.service.ts";

test("rejects images over 4 MB and unsupported MIME types matching backend", () => {
  assert.equal(MAX_UPLOAD_IMAGE_SIZE_BYTES, 4 * 1024 * 1024);

  assert.equal(
    validateImageFile({ type: "image/jpeg", size: MAX_UPLOAD_IMAGE_SIZE_BYTES }),
    null,
  );
  assert.equal(
    validateImageFile({
      type: "image/png",
      size: MAX_UPLOAD_IMAGE_SIZE_BYTES + 1,
    }),
    "Image file size must not exceed 4 MB.",
  );

  for (const badMime of [
    "image/svg+xml",
    "image/gif",
    "application/pdf",
    "text/plain",
  ]) {
    assert.equal(
      validateImageFile({ type: badMime, size: 1024 }),
      "Invalid image format. Allowed: JPEG, PNG, WebP, or AVIF.",
    );
  }

  assert.equal(validatePickupImageUrl(""), null);
  assert.equal(
    validatePickupImageUrl("https://res.cloudinary.com/demo/waste.webp"),
    null,
  );
  assert.notEqual(validatePickupImageUrl("javascript:alert(1)"), null);
  assert.notEqual(validatePickupImageUrl("not-a-url"), null);
});

test("resets file input element value safely across upload, error, and removal", () => {
  const input = { value: "C:\\fakepath\\plastic-bag.jpg" };
  resetFileInputElement(input);
  assert.equal(input.value, "");

  resetFileInputElement(null);
  resetFileInputElement(undefined);
});

test("clears stale wasteImagePublicId when URL is manually edited or removed", () => {
  const uploadedUrl = "https://res.cloudinary.com/demo/clean-bangla/a.jpg";
  const uploadedPublicId = "clean-bangla/waste-requests/a";

  assert.deepEqual(
    applyWasteImageUrlChange(uploadedUrl, uploadedUrl, uploadedPublicId),
    {
      wasteImage: uploadedUrl,
      wasteImagePublicId: uploadedPublicId,
    },
  );

  assert.deepEqual(
    applyWasteImageUrlChange(
      "https://example.com/different.jpg",
      uploadedUrl,
      uploadedPublicId,
    ),
    {
      wasteImage: "https://example.com/different.jpg",
      wasteImagePublicId: undefined,
    },
  );

  assert.deepEqual(
    applyWasteImageUrlChange("", uploadedUrl, uploadedPublicId),
    {
      wasteImage: "",
      wasteImagePublicId: undefined,
    },
  );

  assert.deepEqual(
    resolveWasteImageSubmissionPayload(
      uploadedUrl,
      uploadedUrl,
      uploadedPublicId,
    ),
    {
      wasteImage: uploadedUrl,
      wasteImagePublicId: uploadedPublicId,
    },
  );

  assert.deepEqual(
    resolveWasteImageSubmissionPayload(
      "https://example.com/manual.jpg",
      uploadedUrl,
      uploadedPublicId,
    ),
    {
      wasteImage: "https://example.com/manual.jpg",
    },
  );

  assert.deepEqual(
    resolveWasteImageSubmissionPayload("   ", uploadedUrl, uploadedPublicId),
    {},
  );
});

test("enforces 0.01 step precision and valid numeric bounds for weights", () => {
  assert.deepEqual(validateWasteWeightInput("0.01", "Plastic"), {
    ok: true,
    weight: 0.01,
  });
  assert.deepEqual(validateWasteWeightInput("12.75", "Paper"), {
    ok: true,
    weight: 12.75,
  });
  assert.deepEqual(validateWasteWeightInput("5000", "Metal"), {
    ok: true,
    weight: 5000,
  });

  for (const invalid of ["", "0", "-1", "0.009", "1.234", "5000.01", "abc"]) {
    const res = validateWasteWeightInput(invalid, "Plastic");
    assert.equal(res.ok, false, `Expected ${invalid} to fail`);
  }
});

test("prevents same-tick double-submit and releases lock on failure for retry", async () => {
  let resolveFirst;
  let apiCalls = 0;
  const seenKeys = [];
  let keySeq = 0;

  const samplePayload = {
    wasteItems: [{ categoryId: "cat-1", estimatedWeight: 2.25 }],
    pickupAddress: {
      addressDetails: "House 10, Road 3",
      city: "Dhaka",
      district: "Dhaka",
      serviceAreaId: "area-1",
    },
    preferredPickupDate: "2026-12-29",
    preferredPickupTime: "09:00 AM - 12:00 PM",
  };

  let shouldFail = false;
  const coordinator = createPickupSubmissionCoordinator(
    async (_payload, options) => {
      apiCalls += 1;
      seenKeys.push(options.idempotencyKey);
      if (shouldFail) {
        throw new Error("Network failure");
      }
      return new Promise((resolve) => {
        resolveFirst = () => resolve({ id: "req-1" });
      });
    },
    () => `idem-test-key-${++keySeq}`,
  );

  // Double-click in same tick: second call ignored while first is in flight
  const firstPromise = coordinator.submit(samplePayload);
  const secondPromise = coordinator.submit(samplePayload);

  assert.equal(coordinator.isInFlight(), true);
  assert.deepEqual(await secondPromise, { status: "ignored_duplicate" });
  assert.equal(apiCalls, 1);

  resolveFirst();
  const firstOutcome = await firstPromise;
  assert.equal(firstOutcome.status, "submitted");
  assert.equal(coordinator.isInFlight(), false);

  // Failure releases lock and reuses the active key on immediate retry, until invalidated
  shouldFail = true;
  await assert.rejects(() => coordinator.submit(samplePayload), /Network failure/);
  assert.equal(coordinator.isInFlight(), false);

  const retryKey = coordinator.getActiveIdempotencyKey();
  assert.equal(retryKey, "idem-test-key-2");

  shouldFail = false;
  const retryPromise = coordinator.submit(samplePayload);
  resolveFirst();
  const retryOutcome = await retryPromise;
  assert.equal(retryOutcome.status, "submitted");
  assert.equal(seenKeys[1], seenKeys[2]);
  assert.equal(coordinator.getActiveIdempotencyKey(), null);

  // Editing form after a failure invalidates key so modified data gets a fresh key
  shouldFail = true;
  await assert.rejects(() => coordinator.submit(samplePayload), /Network failure/);
  coordinator.invalidateKey();
  assert.equal(coordinator.getActiveIdempotencyKey(), null);
});

test("createCollectionRequest attaches Idempotency-Key header when provided", async () => {
  const originalFetch = globalThis.fetch;
  const requests = [];

  globalThis.fetch = async (url, init) => {
    const pathname = new URL(String(url), "http://localhost:3000").pathname;
    if (pathname === "/api/auth/token") {
      return new Response(JSON.stringify({ token: "jwt-token" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    requests.push({
      url: String(url),
      headers: Object.fromEntries(new Headers(init?.headers).entries()),
    });
    return new Response(
      JSON.stringify({
        success: true,
        message: "ok",
        data: { id: "req-1", requestNumber: "WST-202612-0001" },
      }),
      { status: 201, headers: { "Content-Type": "application/json" } },
    );
  };

  try {
    await createCollectionRequest(
      {
        wasteItems: [{ categoryId: "cat-1", estimatedWeight: 1.5 }],
        pickupAddress: {
          addressDetails: "House 1, Road 2",
          city: "Dhaka",
          district: "Dhaka",
          serviceAreaId: "area-1",
        },
        preferredPickupDate: "2026-12-29",
        preferredPickupTime: "09:00 AM - 12:00 PM",
      },
      { idempotencyKey: "12345678-abcd-ef01" },
    );

    assert.equal(requests.length, 1);
    assert.equal(requests[0].headers["idempotency-key"], "12345678-abcd-ef01");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("createCollectionRequest translates network/CORS failures into user-friendly message", async () => {
  const originalFetch = globalThis.fetch;

  globalThis.fetch = async (url) => {
    const pathname = new URL(String(url), "http://localhost:3000").pathname;
    if (pathname === "/api/auth/token") {
      return new Response(JSON.stringify({ token: "jwt-token" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    throw new TypeError("Failed to fetch");
  };

  try {
    await assert.rejects(
      () =>
        createCollectionRequest(
          {
            wasteItems: [{ categoryId: "cat-1", estimatedWeight: 1.5 }],
            pickupAddress: {
              addressDetails: "House 1, Road 2",
              city: "Dhaka",
              district: "Dhaka",
              serviceAreaId: "area-1",
            },
            preferredPickupDate: "2026-12-29",
            preferredPickupTime: "09:00 AM - 12:00 PM",
          },
          { idempotencyKey: "12345678-abcd-ef01" },
        ),
      /Unable to reach the CleanBangla API server/,
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
