"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  Power,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { AdminPaginationControls } from "@/components/admin/AdminPaginationControls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAdminPaginatedList } from "@/hooks/useAdminPaginatedList";
import { resolvePaginationAfterDelete } from "@/lib/admin-list";
import {
  deleteOperator,
  listOperators,
  updateOperator,
  updateOperatorStatus,
} from "@/services/operator.service";
import type { Operator } from "@/types/operator";

export function OperatorsListClient() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">(
    "all",
  );
  const [sortOrder, setSortOrder] = useState<"desc" | "asc">("desc");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [editingOperator, setEditingOperator] = useState<Operator | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [deleting, setDeleting] = useState<Operator | null>(null);

  const {
    items: operators,
    setItems: setOperators,
    meta,
    setMeta,
    isLoading,
    errorMessage,
    setErrorMessage,
    successMessage,
    setSuccessMessage,
    refresh,
  } = useAdminPaginatedList({
    query: {
      search: search.trim() || undefined,
      isActive: statusFilter === "all" ? undefined : statusFilter,
      page,
      limit: 10,
      sortOrder,
    },
    fetcher: listOperators,
    fallbackError: "Failed to load operators.",
  });

  const handleToggleStatus = async (op: Operator) => {
    setBusyId(op.id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await updateOperatorStatus(op.id, !op.isActive);
      setOperators((prev) =>
        prev.map((item) => (item.id === op.id ? updated : item)),
      );
      setSuccessMessage(
        `${updated.name} has been ${updated.isActive ? "activated" : "deactivated"}.`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update operator status.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setBusyId(deleting.id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await deleteOperator(deleting.id);
      const { nextPage, nextMeta, shouldStepBack } =
        resolvePaginationAfterDelete(operators.length, meta);
      setOperators((prev) => prev.filter((item) => item.id !== deleting.id));
      setMeta(nextMeta);
      if (editingOperator?.id === deleting.id) {
        setEditingOperator(null);
      }
      setSuccessMessage(`Operator ${deleting.name} deleted.`);
      setDeleting(null);
      if (shouldStepBack) {
        setPage(nextPage);
      } else {
        refresh();
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete operator.",
      );
      setDeleting(null);
    } finally {
      setBusyId(null);
    }
  };

  const openEdit = (op: Operator) => {
    setEditingOperator(op);
    setEditName(op.name);
    setEditPhone(op.phone ?? "");
    setErrorMessage(null);
    setSuccessMessage(null);
  };

  const handleEditSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingOperator) return;

    const trimmedName = editName.trim();
    const trimmedPhone = editPhone.trim();

    if (trimmedName.length < 2) {
      setErrorMessage("Name must be at least 2 characters.");
      return;
    }
    if (
      trimmedPhone.length > 0 &&
      (trimmedPhone.length < 6 ||
        trimmedPhone.length > 20 ||
        !/^[+\d\s()-]+$/.test(trimmedPhone))
    ) {
      setErrorMessage("Please enter a valid phone number.");
      return;
    }

    setIsSavingEdit(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await updateOperator(editingOperator.id, {
        name: trimmedName,
        ...(trimmedPhone ? { phone: trimmedPhone } : {}),
      });
      setOperators((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditingOperator(null);
      setSuccessMessage(`Updated ${updated.name} successfully.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update operator.",
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Operators</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create, edit, activate, or deactivate CleanBangla collection
            operators.
          </p>
        </div>
        <Link href="/admin/operators/create">
          <Button className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700">
            <UserPlus className="h-4 w-4" />
            Create Operator
          </Button>
        </Link>
      </div>

      {/* Search, Filter & Sort */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(["all", "true", "false"] as const).map((status) => (
            <Button
              key={status}
              type="button"
              size="sm"
              variant={statusFilter === status ? "default" : "outline"}
              onClick={() => {
                setPage(1);
                setStatusFilter(status);
              }}
              className={
                statusFilter === status
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : ""
              }
            >
              {status === "all"
                ? "All"
                : status === "true"
                  ? "Active"
                  : "Inactive"}
            </Button>
          ))}
          <select
            value={sortOrder}
            onChange={(e) => {
              setPage(1);
              setSortOrder(e.target.value as "desc" | "asc");
            }}
            aria-label="Sort operators"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm text-foreground"
          >
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </select>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-600/30 bg-emerald-50 p-3 text-sm text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {editingOperator && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-lg">
                Edit Operator: {editingOperator.name}
              </CardTitle>
              <CardDescription>{editingOperator.email}</CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setEditingOperator(null)}
              aria-label="Close edit form"
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="edit-op-name">Full Name</Label>
                  <Input
                    id="edit-op-name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    disabled={isSavingEdit}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-op-phone">Phone Number</Label>
                  <Input
                    id="edit-op-phone"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    disabled={isSavingEdit}
                    placeholder="+880 1700-000000"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingOperator(null)}
                  disabled={isSavingEdit}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingEdit}
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  {isSavingEdit ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading operators...
            </div>
          ) : operators.length === 0 ? (
            <div className="py-12 text-center text-sm text-muted-foreground">
              {search.trim() || statusFilter !== "all"
                ? "No operators match your search or filter."
                : "No operators found. Create your first operator to get started."}
            </div>
          ) : (
            <div className="divide-y divide-border">
              {operators.map((op) => {
                const isBusy = busyId === op.id;
                return (
                  <div
                    key={op.id}
                    className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">
                          {op.name}
                        </span>
                        <Badge
                          variant={op.isActive ? "default" : "destructive"}
                          className={
                            op.isActive
                              ? "bg-emerald-600 text-white hover:bg-emerald-600"
                              : ""
                          }
                        >
                          {op.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {op.email}
                        {op.phone ? ` · ${op.phone}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/admin/operators/${op.id}`}>
                        <Button variant="outline" size="sm">
                          Details
                        </Button>
                      </Link>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(op)}
                        disabled={isBusy}
                        className="gap-1.5"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleStatus(op)}
                        disabled={isBusy}
                        className="gap-1.5"
                      >
                        <Power className="h-3.5 w-3.5" />
                        {op.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleting(op)}
                        disabled={isBusy}
                        className="gap-1.5"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <AdminPaginationControls
        meta={meta}
        page={page}
        disabled={isLoading}
        onPageChange={setPage}
      />

      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && busyId !== deleting?.id) {
            setDeleting(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Operator</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete operator{" "}
              <strong>{deleting?.name}</strong>? Operators assigned to
              collection requests cannot be deleted and should be deactivated
              instead.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleting(null)}
              disabled={busyId === deleting?.id}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={busyId === deleting?.id}
            >
              {busyId === deleting?.id ? "Deleting..." : "Confirm Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
