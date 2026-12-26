"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Loader2,
  Mail,
  Phone,
  Scale,
  User as UserIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getOperatorDetails } from "@/services/operator.service";
import type { OperatorDetailsResponse } from "@/types/operator";

interface OperatorDetailsClientProps {
  operatorId: string;
}

export function OperatorDetailsClient({
  operatorId,
}: OperatorDetailsClientProps) {
  const [details, setDetails] = useState<OperatorDetailsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getOperatorDetails(operatorId)
      .then((data) => {
        if (active) {
          setDetails(data);
          setErrorMessage(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : "Failed to load operator details.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [operatorId]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading operator details...
      </div>
    );
  }

  if (errorMessage || !details) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Link href="/admin/operators">
          <Button variant="ghost" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Operators
          </Button>
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage ?? "Operator not found."}</span>
        </div>
      </div>
    );
  }

  const { operator, stats, assignedRequests } = details;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link href="/admin/operators">
          <Button variant="ghost" size="sm" className="gap-1.5">
            <ArrowLeft className="h-4 w-4" />
            Back to Operators
          </Button>
        </Link>
      </div>

      {/* Operator Profile Card */}
      <Card>
        <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted">
              {operator.image ? (
                <Image
                  src={operator.image}
                  alt={operator.name}
                  fill
                  unoptimized
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <UserIcon className="h-7 w-7 text-muted-foreground" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">
                  {operator.name}
                </h1>
                <Badge variant="secondary">{operator.role}</Badge>
                <Badge
                  variant={operator.isActive ? "default" : "destructive"}
                  className={
                    operator.isActive ? "bg-emerald-600 text-white" : ""
                  }
                >
                  {operator.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
              <div className="mt-1 flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {operator.email}
                </span>
                {operator.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    {operator.phone}
                  </span>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Operator Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Assigned
            </CardTitle>
            <ClipboardList className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAssigned}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending / In Progress
            </CardTitle>
            <Clock className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pending}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Completed
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completed}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Collected Weight
            </CardTitle>
            <Scale className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats.collectedWeight.toFixed(2)} kg
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assigned Requests List */}
      <Card>
        <CardHeader>
          <CardTitle>Assigned Collection Requests</CardTitle>
          <CardDescription>
            Recent pickup requests assigned to {operator.name}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {assignedRequests.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No collection requests are currently assigned to this operator.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {assignedRequests.map((req) => (
                <div
                  key={req.id}
                  className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-semibold">
                        {req.requestNumber}
                      </span>
                      <Badge variant="secondary">{req.requestStatus}</Badge>
                      <Badge variant="outline">{req.paymentStatus}</Badge>
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(req.preferredPickupDate).toLocaleDateString()} ·{" "}
                      {req.serviceAreaName}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-emerald-700">
                      ৳{(req.finalTotalFee ?? req.estimatedTotalFee).toFixed(2)}
                    </span>
                    <Link href={`/admin/requests/${req.id}`}>
                      <Button variant="outline" size="sm">
                        View Request
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
