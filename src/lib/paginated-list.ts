import type { PaginatedResponse, PaginationMeta } from "@/types/wasteCategory";

export const SEARCH_DEBOUNCE_MS = 300;

/**
 * Computes the next page and optimistic pagination metadata after removing an
 * item from a paginated list so emptying a page > 1 steps back cleanly.
 */
export function resolvePaginationAfterDelete(
  currentItemsCount: number,
  currentMeta: PaginationMeta,
): { nextPage: number; nextMeta: PaginationMeta; shouldStepBack: boolean } {
  const safeLimit = Math.max(1, currentMeta.limit || 10);
  const nextTotal = Math.max(0, currentMeta.total - 1);
  const nextTotalPages = Math.max(1, Math.ceil(nextTotal / safeLimit));
  const shouldStepBack = currentItemsCount <= 1 && currentMeta.page > 1;
  const nextPage = shouldStepBack
    ? Math.max(1, currentMeta.page - 1)
    : Math.min(Math.max(1, currentMeta.page), nextTotalPages);

  return {
    nextPage,
    shouldStepBack,
    nextMeta: {
      ...currentMeta,
      page: nextPage,
      total: nextTotal,
      totalPages: nextTotalPages,
    },
  };
}

/**
 * Collects all items across paginated backend endpoints.
 */
export async function fetchAllPaginatedItems<TItem>(
  fetchPage: (page: number) => Promise<PaginatedResponse<TItem>>,
): Promise<TItem[]> {
  const collected: TItem[] = [];
  let page = 1;
  let totalPages = 1;

  do {
    const response = await fetchPage(page);
    collected.push(...(response.data ?? []));
    totalPages = Math.max(1, response.meta?.totalPages ?? 1);
    page += 1;
  } while (page <= totalPages);

  return collected;
}

export interface ListCoordinatorCallbacks<TItem> {
  onLoadingChange: (isLoading: boolean) => void;
  onErrorChange: (errorMessage: string | null) => void;
  onDataChange: (items: TItem[], meta: PaginationMeta) => void;
}

export interface ListCoordinatorOptions {
  debounceMs?: number;
  initialSearch?: string;
  setTimer?: typeof setTimeout;
  clearTimer?: typeof clearTimeout;
}

/**
 * Coordinates debounced search queries, loading/error resets before every fetch,
 * and monotonic sequence guards so stale responses never overwrite newer ones.
 */
export function createPaginatedListController<TQuery extends object, TItem>(
  fetcher: (query: TQuery) => Promise<{ data: TItem[]; meta: PaginationMeta }>,
  fallbackError: string,
  callbacks: ListCoordinatorCallbacks<TItem>,
  options: ListCoordinatorOptions = {},
) {
  const debounceMs = options.debounceMs ?? SEARCH_DEBOUNCE_MS;
  const setTimer = options.setTimer ?? setTimeout;
  const clearTimer = options.clearTimer ?? clearTimeout;

  let lastDispatchedSearch = (options.initialSearch ?? "").trim();
  let pendingTimer: ReturnType<typeof setTimeout> | null = null;
  let activeSeq = 0;
  let disposed = false;

  const clearPendingTimer = () => {
    if (pendingTimer !== null) {
      clearTimer(pendingTimer);
      pendingTimer = null;
    }
  };

  const scheduleFetch = (query: TQuery, immediate = false) => {
    if (disposed) return;

    clearPendingTimer();
    activeSeq += 1;
    const seq = activeSeq;
    const rawSearch = (query as { search?: unknown }).search;
    const normalizedSearch =
      typeof rawSearch === "string" ? rawSearch.trim() : "";
    const delayMs =
      !immediate && normalizedSearch !== lastDispatchedSearch ? debounceMs : 0;

    pendingTimer = setTimer(() => {
      pendingTimer = null;
      if (disposed || seq !== activeSeq) return;

      lastDispatchedSearch = normalizedSearch;
      callbacks.onLoadingChange(true);
      callbacks.onErrorChange(null);

      Promise.resolve()
        .then(() => fetcher(query))
        .then((res) => {
          if (disposed || seq !== activeSeq) return;
          callbacks.onDataChange(res.data, res.meta);
          callbacks.onErrorChange(null);
        })
        .catch((err: unknown) => {
          if (disposed || seq !== activeSeq) return;
          callbacks.onErrorChange(
            err instanceof Error ? err.message : fallbackError,
          );
        })
        .finally(() => {
          if (disposed || seq !== activeSeq) return;
          callbacks.onLoadingChange(false);
        });
    }, delayMs);
  };

  const dispose = () => {
    disposed = true;
    activeSeq += 1;
    clearPendingTimer();
  };

  return {
    scheduleFetch,
    dispose,
  };
}
