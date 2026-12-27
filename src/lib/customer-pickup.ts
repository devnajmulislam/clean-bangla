import type { CreateCollectionRequestPayload } from "@/types/collectionRequest";

export const MIN_PICKUP_WEIGHT_KG = 0.01;
export const MAX_PICKUP_WEIGHT_KG = 5000;

export function roundWeightTo2Decimals(value: number): number {
  return Number(value.toFixed(2));
}

export type WeightValidationResult =
  | { ok: true; weight: number }
  | { ok: false; error: string };

/**
 * Validates customer estimated weight inputs aligned with 0.01 kg step precision
 * and backend schema bounds (0.01..5000 kg, max 2 decimal places).
 */
export function validateWasteWeightInput(
  rawValue: string,
  categoryName: string,
): WeightValidationResult {
  const trimmed = rawValue.trim();
  const parsed = Number(trimmed);

  if (!trimmed || !Number.isFinite(parsed) || parsed <= 0) {
    return {
      ok: false,
      error: `Please enter a valid positive weight (at least 0.01 kg) for ${categoryName}.`,
    };
  }

  if (parsed < MIN_PICKUP_WEIGHT_KG) {
    return {
      ok: false,
      error: `Estimated weight for ${categoryName} must be at least ${MIN_PICKUP_WEIGHT_KG} kg.`,
    };
  }

  if (parsed > MAX_PICKUP_WEIGHT_KG) {
    return {
      ok: false,
      error: `Estimated weight for ${categoryName} cannot exceed ${MAX_PICKUP_WEIGHT_KG} kg.`,
    };
  }

  if (Math.abs(Math.round(parsed * 100) - parsed * 100) > 1e-6) {
    return {
      ok: false,
      error: `Estimated weight for ${categoryName} can have at most 2 decimal places (step 0.01).`,
    };
  }

  return {
    ok: true,
    weight: roundWeightTo2Decimals(parsed),
  };
}

/**
 * Validates an optional manually entered waste image URL.
 */
export function validatePickupImageUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (trimmed.length > 1000) {
    return "Waste image URL must not exceed 1000 characters.";
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return "Waste image URL must start with http:// or https://.";
    }
    return null;
  } catch {
    return "Waste image must be a valid URL (http:// or https://).";
  }
}

/**
 * Updates `wasteImage` while immediately dropping `wasteImagePublicId` if the URL
 * was cleared or changed away from the last uploaded Cloudinary asset URL.
 */
export function applyWasteImageUrlChange(
  nextUrl: string,
  uploadedImageUrl: string,
  currentPublicId?: string,
): {
  wasteImage: string;
  wasteImagePublicId: string | undefined;
} {
  const isMatchingUploadedAsset =
    Boolean(currentPublicId) &&
    Boolean(uploadedImageUrl) &&
    nextUrl.trim() === uploadedImageUrl;

  return {
    wasteImage: nextUrl,
    wasteImagePublicId: isMatchingUploadedAsset ? currentPublicId : undefined,
  };
}

/**
 * Resolves `wasteImage` and `wasteImagePublicId` for submission so a stale
 * Cloudinary public ID is never sent alongside a cleared or replaced URL.
 */
export function resolveWasteImageSubmissionPayload(
  wasteImageUrl: string,
  uploadedImageUrl: string,
  wasteImagePublicId?: string,
): Pick<CreateCollectionRequestPayload, "wasteImage" | "wasteImagePublicId"> {
  const trimmedUrl = wasteImageUrl.trim();
  if (!trimmedUrl) {
    return {};
  }

  const isMatchingUploadedAsset =
    Boolean(wasteImagePublicId) &&
    Boolean(uploadedImageUrl) &&
    trimmedUrl === uploadedImageUrl;

  return {
    wasteImage: trimmedUrl,
    ...(isMatchingUploadedAsset ? { wasteImagePublicId } : {}),
  };
}

export interface ResettableFileInput {
  value: string;
}

export function resetFileInputElement(
  input: ResettableFileInput | null | undefined,
): void {
  if (input) {
    input.value = "";
  }
}

export function generateSubmissionIdempotencyKey(): string {
  if (
    typeof globalThis.crypto !== "undefined" &&
    typeof globalThis.crypto.randomUUID === "function"
  ) {
    return globalThis.crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Coordinates pickup submission with a synchronous re-entry lock to block
 * double-click submissions in the same render tick, preserves an idempotency
 * key across safe retries of the same payload, and unlocks on error.
 */
export function createPickupSubmissionCoordinator<TResult>(
  submitFn: (
    payload: CreateCollectionRequestPayload,
    options: { idempotencyKey: string },
  ) => Promise<TResult>,
  createKey: () => string = generateSubmissionIdempotencyKey,
) {
  let inFlight = false;
  let activeIdempotencyKey: string | null = null;

  const invalidateKey = () => {
    if (!inFlight) {
      activeIdempotencyKey = null;
    }
  };

  const submit = async (
    payload: CreateCollectionRequestPayload,
  ): Promise<
    | { status: "submitted"; result: TResult; idempotencyKey: string }
    | { status: "ignored_duplicate" }
  > => {
    if (inFlight) {
      return { status: "ignored_duplicate" };
    }

    inFlight = true;
    const idempotencyKey = activeIdempotencyKey ?? createKey();
    activeIdempotencyKey = idempotencyKey;

    try {
      const result = await submitFn(payload, { idempotencyKey });
      activeIdempotencyKey = null;
      return { status: "submitted", result, idempotencyKey };
    } finally {
      inFlight = false;
    }
  };

  return {
    submit,
    invalidateKey,
    isInFlight: () => inFlight,
    getActiveIdempotencyKey: () => activeIdempotencyKey,
  };
}
