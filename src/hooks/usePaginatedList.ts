"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  createPaginatedListController,
  SEARCH_DEBOUNCE_MS,
} from "@/lib/paginated-list";
import type { PaginationMeta } from "@/types/wasteCategory";

export interface UsePaginatedListOptions<
  TQuery extends { search?: string },
  TItem,
> {
  query: TQuery;
  fetcher: (query: TQuery) => Promise<{ data: TItem[]; meta: PaginationMeta }>;
  fallbackError: string;
  defaultLimit?: number;
  debounceMs?: number;
  onDataLoaded?: (items: TItem[], meta: PaginationMeta) => void;
}

/**
 * Shared React hook for paginated views: manages debounced search, loading
 * states, stale-error clearing across search/filter/sort/page changes, and refresh.
 */
export function usePaginatedList<TQuery extends { search?: string }, TItem>({
  query,
  fetcher,
  fallbackError,
  defaultLimit = 10,
  debounceMs = SEARCH_DEBOUNCE_MS,
  onDataLoaded,
}: UsePaginatedListOptions<TQuery, TItem>) {
  const [items, setItems] = useState<TItem[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: defaultLimit,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const controllerRef = useRef<ReturnType<
    typeof createPaginatedListController<TQuery, TItem>
  > | null>(null);
  const onDataLoadedRef = useRef(onDataLoaded);

  useEffect(() => {
    onDataLoadedRef.current = onDataLoaded;
  }, [onDataLoaded]);

  const queryKey = JSON.stringify(query);

  useEffect(() => {
    const controller = createPaginatedListController<TQuery, TItem>(
      fetcher,
      fallbackError,
      {
        onLoadingChange: setIsLoading,
        onErrorChange: setErrorMessage,
        onDataChange: (nextItems, nextMeta) => {
          setItems(nextItems);
          setMeta(nextMeta);
          onDataLoadedRef.current?.(nextItems, nextMeta);
        },
      },
      { debounceMs },
    );
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [fetcher, fallbackError, debounceMs]);

  useEffect(() => {
    const parsedQuery = JSON.parse(queryKey) as TQuery;
    controllerRef.current?.scheduleFetch(parsedQuery);
  }, [queryKey, refreshTick]);

  const refresh = useCallback(() => {
    setRefreshTick((tick) => tick + 1);
  }, []);

  return {
    items,
    setItems,
    meta,
    setMeta,
    isLoading,
    errorMessage,
    setErrorMessage,
    successMessage,
    setSuccessMessage,
    refresh,
  };
}
