"use client";

import { Button } from "@/components/ui/button";
import type { PaginationMeta } from "@/types/wasteCategory";

interface AdminPaginationControlsProps {
  meta: PaginationMeta;
  page: number;
  disabled?: boolean;
  onPageChange: (nextPage: number) => void;
}

export function AdminPaginationControls({
  meta,
  page,
  disabled = false,
  onPageChange,
}: AdminPaginationControlsProps) {
  if (meta.totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
      <span className="text-muted-foreground">
        Page {meta.page} of {meta.totalPages} ({meta.total} total)
      </span>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || page <= 1}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || page >= meta.totalPages}
          onClick={() => onPageChange(Math.min(meta.totalPages, page + 1))}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
