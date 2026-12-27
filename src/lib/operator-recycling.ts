import type {
  OperatorCollectionRequest,
  OperatorCollectionRequestDetails,
  ProcessRecyclingPayload,
} from "@/types/operatorRequest";

export interface CategoryRecyclingFormState {
  recyclableWeight: string;
  nonRecyclableWeight: string;
  recyclingCenter: string;
  processingNotes: string;
}

export type RecyclingFormsMap = Record<string, CategoryRecyclingFormState>;
export type ProcessingByRequestMap = Record<string, string>;

export function getRecyclingFormKey(
  requestId: string,
  categoryId: string,
): string {
  return `${requestId}:${categoryId}`;
}

export function isRequestProcessing(
  processingByRequest: ProcessingByRequestMap,
  requestId: string,
): boolean {
  return typeof processingByRequest[requestId] === "string";
}

export function isCategoryProcessing(
  processingByRequest: ProcessingByRequestMap,
  requestId: string,
  categoryId: string,
): boolean {
  return processingByRequest[requestId] === categoryId;
}

/**
 * Initializes default form state for loaded requests without overwriting
 * existing in-progress user inputs on unrelated requests or pending sibling items.
 */
export function buildRecyclingFormsForRequests(
  requests: OperatorCollectionRequest[],
  prevForms: RecyclingFormsMap,
): RecyclingFormsMap {
  const next: RecyclingFormsMap = { ...prevForms };
  for (const req of requests) {
    for (const item of req.wasteItems) {
      const key = getRecyclingFormKey(req.id, item.categoryId);
      if (!next[key]) {
        next[key] = {
          recyclableWeight:
            item.recyclableWeight !== null
              ? String(item.recyclableWeight)
              : String(item.actualWeight ?? 0),
          nonRecyclableWeight:
            item.nonRecyclableWeight !== null
              ? String(item.nonRecyclableWeight)
              : "0",
          recyclingCenter: item.recyclingCenter ?? "",
          processingNotes: item.processingNotes ?? "",
        };
      }
    }
  }
  return next;
}

export function updateRecyclingFormField(
  prevForms: RecyclingFormsMap,
  key: string,
  field: keyof CategoryRecyclingFormState,
  value: string,
): RecyclingFormsMap {
  return {
    ...prevForms,
    [key]: {
      ...(prevForms[key] ?? {
        recyclableWeight: "0",
        nonRecyclableWeight: "0",
        recyclingCenter: "",
        processingNotes: "",
      }),
      [field]: value,
    },
  };
}

export function applyProcessedRequestToList(
  prevRequests: OperatorCollectionRequest[],
  updated: OperatorCollectionRequest,
): OperatorCollectionRequest[] {
  return updated.requestStatus === "COMPLETED"
    ? prevRequests.filter((r) => r.id !== updated.id)
    : prevRequests.map((r) => (r.id === updated.id ? updated : r));
}

/**
 * Preserves sibling pending category inputs and other requests' inputs after
 * updating or completing a request.
 */
export function reconcileRecyclingFormsAfterUpdate(
  prevForms: RecyclingFormsMap,
  updated: OperatorCollectionRequest,
): RecyclingFormsMap {
  if (updated.requestStatus === "COMPLETED") {
    const next: RecyclingFormsMap = {};
    const prefix = `${updated.id}:`;
    for (const [key, val] of Object.entries(prevForms)) {
      if (!key.startsWith(prefix)) {
        next[key] = val;
      }
    }
    return next;
  }

  return buildRecyclingFormsForRequests([updated], prevForms);
}

export interface RecyclingControllerCallbacks {
  onLockChange: (requestId: string, categoryId: string | null) => void;
  onRequestUpdated: (updated: OperatorCollectionRequestDetails) => void;
  onErrorChange: (message: string | null) => void;
  onSuccessChange: (message: string | null) => void;
}

export interface SubmitCategoryArgs {
  request: OperatorCollectionRequest;
  categoryId: string;
  actualWeight: number;
  form?: CategoryRecyclingFormState;
}

export type SubmitCategoryResult =
  | { status: "ignored_in_flight" }
  | { status: "invalid" }
  | { status: "success"; updated: OperatorCollectionRequestDetails }
  | { status: "error"; error: unknown };

/**
 * Coordinates per-request submission locking on the standalone Operator Recycling
 * page so processing one category disables sibling categories on the same request
 * and prevents duplicate submissions while other requests stay interactive.
 */
export function createOperatorRecyclingController(
  processRequest: (
    requestId: string,
    payload: ProcessRecyclingPayload,
  ) => Promise<OperatorCollectionRequestDetails>,
  callbacks: RecyclingControllerCallbacks,
) {
  const inFlightRequestIds = new Set<string>();
  let disposed = false;

  const submitCategory = async ({
    request,
    categoryId,
    actualWeight,
    form,
  }: SubmitCategoryArgs): Promise<SubmitCategoryResult> => {
    if (disposed || inFlightRequestIds.has(request.id)) {
      return { status: "ignored_in_flight" };
    }
    if (!form) {
      return { status: "invalid" };
    }

    const recyclable = Number(form.recyclableWeight);
    const nonRecyclable = Number(form.nonRecyclableWeight);

    if (
      !Number.isFinite(recyclable) ||
      !Number.isFinite(nonRecyclable) ||
      recyclable < 0 ||
      nonRecyclable < 0
    ) {
      callbacks.onErrorChange(
        "Recyclable and non-recyclable weights must be valid non-negative numbers.",
      );
      return { status: "invalid" };
    }

    if (Math.abs(recyclable + nonRecyclable - actualWeight) > 0.01) {
      callbacks.onErrorChange(
        `Recyclable (${recyclable} kg) + Non-Recyclable (${nonRecyclable} kg) must equal Actual Collected Weight (${actualWeight} kg).`,
      );
      return { status: "invalid" };
    }

    inFlightRequestIds.add(request.id);
    callbacks.onLockChange(request.id, categoryId);
    callbacks.onErrorChange(null);
    callbacks.onSuccessChange(null);

    try {
      const updated = await processRequest(request.id, {
        wasteItems: [
          {
            categoryId,
            recyclableWeight: recyclable,
            nonRecyclableWeight: nonRecyclable,
            ...(form.recyclingCenter.trim()
              ? { recyclingCenter: form.recyclingCenter.trim() }
              : {}),
            ...(form.processingNotes.trim()
              ? { processingNotes: form.processingNotes.trim() }
              : {}),
          },
        ],
      });

      if (!disposed) {
        callbacks.onRequestUpdated(updated);
        callbacks.onSuccessChange(
          updated.requestStatus === "COMPLETED"
            ? `All categories processed! Request ${updated.requestNumber} is now COMPLETED.`
            : `Recycling record saved for ${updated.requestNumber}.`,
        );
      }

      return { status: "success", updated };
    } catch (err) {
      if (!disposed) {
        callbacks.onErrorChange(
          err instanceof Error
            ? err.message
            : "Failed to save recycling processing record.",
        );
      }
      return { status: "error", error: err };
    } finally {
      inFlightRequestIds.delete(request.id);
      if (!disposed) {
        callbacks.onLockChange(request.id, null);
      }
    }
  };

  const dispose = () => {
    disposed = true;
    inFlightRequestIds.clear();
  };

  return {
    submitCategory,
    isRequestInFlight: (requestId: string) => inFlightRequestIds.has(requestId),
    dispose,
  };
}
