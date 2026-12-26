import { Recycle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { WasteItemSnapshot } from "@/types/collectionRequest";

interface RecyclingSummaryCardProps {
  wasteItems: WasteItemSnapshot[];
  requestStatus: string;
}

export function RecyclingSummaryCard({
  wasteItems,
  requestStatus,
}: RecyclingSummaryCardProps) {
  const showSection =
    requestStatus === "PAID" ||
    requestStatus === "COMPLETED" ||
    wasteItems.some((item) => item.processingStatus === "PROCESSED");

  if (!showSection) {
    return null;
  }

  const processedCount = wasteItems.filter(
    (w) => w.processingStatus === "PROCESSED",
  ).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Recycle className="h-5 w-5 text-emerald-600" />
            <CardTitle className="text-base">Recycling Processing</CardTitle>
          </div>
          <Badge variant="secondary">
            {processedCount} of {wasteItems.length} categories processed
          </Badge>
        </div>
        <CardDescription>
          {requestStatus === "COMPLETED"
            ? "All categories have been processed and recycled."
            : "Operator is processing collected waste categories."}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {wasteItems.map((item) => {
          const isProcessed = item.processingStatus === "PROCESSED";
          return (
            <div
              key={item.categoryId}
              className="rounded-md border border-border p-3 text-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{item.categoryName}</span>
                <Badge
                  variant={isProcessed ? "default" : "secondary"}
                  className={
                    isProcessed
                      ? "bg-emerald-600 text-white hover:bg-emerald-600"
                      : ""
                  }
                >
                  {item.processingStatus}
                </Badge>
              </div>
              <div className="mt-2 grid gap-2 text-xs text-muted-foreground sm:grid-cols-3">
                <span>Actual: {item.actualWeight ?? "—"} kg</span>
                <span>
                  Recyclable:{" "}
                  {item.recyclableWeight !== null
                    ? `${item.recyclableWeight} kg`
                    : "—"}
                </span>
                <span>
                  Non-recyclable:{" "}
                  {item.nonRecyclableWeight !== null
                    ? `${item.nonRecyclableWeight} kg`
                    : "—"}
                </span>
              </div>
              {item.recyclingCenter && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Center: {item.recyclingCenter}
                </p>
              )}
              {item.processingNotes && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Notes: {item.processingNotes}
                </p>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
