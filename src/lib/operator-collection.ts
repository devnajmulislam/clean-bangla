import type {
  OperatorCollectionRequestDetails,
  RecordCollectionPayload,
  SchedulePickupPayload,
} from "@/types/operatorRequest";

export const MAX_CATEGORY_WEIGHT_KG = 10000;

export function roundTo2Decimals(value: number): number {
  return Number(value.toFixed(2));
}

export interface CollectionPreviewItem {
  categoryId: string;
  categoryName: string;
  pricePerKg: number;
  actualWeight: number;
  feePreview: number;
}

export interface CollectionPreviewSummary {
  totalWeight: number;
  totalFee: number;
  items: CollectionPreviewItem[];
}

/**
 * Mirrors backend `recordCollection` 2-decimal rounding and locked-price fee math.
 */
export function calculateCollectionPreviewTotals(
  wasteItems: Array<{
    categoryId: string;
    categoryName: string;
    pricePerKg: number;
  }>,
  actualWeights: Record<string, string>,
): CollectionPreviewSummary {
  let totalWeight = 0;
  let totalFee = 0;
  const items: CollectionPreviewItem[] = [];

  for (const item of wasteItems) {
    const raw = actualWeights[item.categoryId];
    const parsed = Number(raw);
    const validWeight =
      raw !== undefined &&
      raw.trim() !== "" &&
      Number.isFinite(parsed) &&
      parsed >= 0
        ? roundTo2Decimals(parsed)
        : 0;
    const itemFee = roundTo2Decimals(validWeight * item.pricePerKg);
    totalWeight = roundTo2Decimals(totalWeight + validWeight);
    totalFee = roundTo2Decimals(totalFee + itemFee);
    items.push({
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      pricePerKg: item.pricePerKg,
      actualWeight: validWeight,
      feePreview: itemFee,
    });
  }

  return { totalWeight, totalFee, items };
}

export type ParseCollectionWeightsResult =
  | {
      ok: true;
      wasteItems: RecordCollectionPayload["wasteItems"];
      summary: CollectionPreviewSummary;
    }
  | { ok: false; error: string };

/**
 * Validates entered category weights against backend bounds (0..10000 kg)
 * and builds the normalized submission payload + confirmation summary.
 */
export function parseCollectionWeights(
  wasteItems: Array<{
    categoryId: string;
    categoryName: string;
    pricePerKg: number;
  }>,
  actualWeights: Record<string, string>,
): ParseCollectionWeightsResult {
  const parsedItems: RecordCollectionPayload["wasteItems"] = [];

  for (const item of wasteItems) {
    const raw = actualWeights[item.categoryId];
    const num = Number(raw);
    if (
      raw === undefined ||
      raw.trim() === "" ||
      !Number.isFinite(num) ||
      num < 0
    ) {
      return {
        ok: false,
        error: `Please enter a valid non-negative actual weight for ${item.categoryName}.`,
      };
    }
    if (num > MAX_CATEGORY_WEIGHT_KG) {
      return {
        ok: false,
        error: `Actual weight for ${item.categoryName} cannot exceed ${MAX_CATEGORY_WEIGHT_KG} kg.`,
      };
    }
    parsedItems.push({
      categoryId: item.categoryId,
      actualWeight: roundTo2Decimals(num),
    });
  }

  return {
    ok: true,
    wasteItems: parsedItems,
    summary: calculateCollectionPreviewTotals(wasteItems, actualWeights),
  };
}

/**
 * Ensures `collectionProofPublicId` is only included when `proofImageUrl`
 * still matches the exact Cloudinary asset URL produced by the upload call.
 */
export function resolveCollectionProofPayload(
  proofImageUrl: string,
  uploadedProofUrl: string,
  proofPublicId?: string,
): Pick<
  RecordCollectionPayload,
  "collectionProofImage" | "collectionProofPublicId"
> {
  const trimmedUrl = proofImageUrl.trim();
  if (!trimmedUrl) {
    return {};
  }

  const isMatchingUploadedAsset =
    Boolean(proofPublicId) &&
    Boolean(uploadedProofUrl) &&
    trimmedUrl === uploadedProofUrl;

  return {
    collectionProofImage: trimmedUrl,
    ...(isMatchingUploadedAsset ? { collectionProofPublicId: proofPublicId } : {}),
  };
}

export interface CollectionConfirmState {
  summary: CollectionPreviewSummary;
  payload: RecordCollectionPayload;
}

/**
 * Prevents concurrent/duplicate collection submission calls even within the
 * same render tick before disabled UI state paints.
 */
export function createCollectionSubmissionCoordinator(
  submitFn: (
    requestId: string,
    payload: RecordCollectionPayload,
  ) => Promise<void>,
) {
  let inFlight = false;

  const confirmAndSubmit = async (
    requestId: string,
    payload: RecordCollectionPayload,
  ): Promise<"submitted" | "ignored_duplicate"> => {
    if (inFlight) {
      return "ignored_duplicate";
    }
    inFlight = true;
    try {
      await submitFn(requestId, payload);
      return "submitted";
    } finally {
      inFlight = false;
    }
  };

  return {
    confirmAndSubmit,
    isInFlight: () => inFlight,
  };
}

export interface ScheduleDialogCallbacks {
  onOpenChange: (open: boolean) => void;
  onErrorChange: (message: string | null) => void;
  onSubmittingChange: (submitting: boolean) => void;
  onScheduled: (updated: OperatorCollectionRequestDetails) => void;
}

/**
 * Coordinates Schedule Dialog open/close, validation, in-dialog errors,
 * and state preservation across failures.
 */
export function createScheduleDialogController(
  scheduleFn: (
    requestId: string,
    payload: SchedulePickupPayload,
  ) => Promise<OperatorCollectionRequestDetails>,
  callbacks: ScheduleDialogCallbacks,
) {
  let submitting = false;

  const open = () => {
    callbacks.onErrorChange(null);
    callbacks.onOpenChange(true);
  };

  const close = () => {
    if (submitting) return;
    callbacks.onErrorChange(null);
    callbacks.onOpenChange(false);
  };

  const submit = async (params: {
    requestId: string;
    scheduledDate: string;
    todayDate: string;
    scheduledTime: string;
    note: string;
  }): Promise<boolean> => {
    if (submitting) return false;
    callbacks.onErrorChange(null);

    if (!params.scheduledDate || params.scheduledDate < params.todayDate) {
      callbacks.onErrorChange("Scheduled date cannot be in the past.");
      return false;
    }

    submitting = true;
    callbacks.onSubmittingChange(true);

    try {
      const updated = await scheduleFn(params.requestId, {
        scheduledDate: params.scheduledDate,
        scheduledTime: params.scheduledTime,
        ...(params.note.trim() ? { note: params.note.trim() } : {}),
      });
      callbacks.onScheduled(updated);
      callbacks.onErrorChange(null);
      callbacks.onOpenChange(false);
      return true;
    } catch (err) {
      callbacks.onErrorChange(
        err instanceof Error ? err.message : "Failed to schedule pickup.",
      );
      return false;
    } finally {
      submitting = false;
      callbacks.onSubmittingChange(false);
    }
  };

  return { open, close, submit };
}
