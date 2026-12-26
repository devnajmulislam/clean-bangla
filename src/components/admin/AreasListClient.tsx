"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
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
import { Textarea } from "@/components/ui/textarea";
import {
  deleteServiceArea,
  listAdminServiceAreas,
  updateServiceArea,
  updateServiceAreaStatus,
} from "@/services/serviceArea.service";
import type { ServiceArea } from "@/types/serviceArea";
import type { PaginationMeta } from "@/types/wasteCategory";

export function AreasListClient() {
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "true" | "false">(
    "all",
  );
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Edit dialog state
  const [editing, setEditing] = useState<ServiceArea | null>(null);
  const [editName, setEditName] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editDistrict, setEditDistrict] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Delete confirmation dialog state
  const [deleting, setDeleting] = useState<ServiceArea | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchAreas() {
      try {
        const res = await listAdminServiceAreas({
          search: search.trim() || undefined,
          isActive: statusFilter === "all" ? undefined : statusFilter,
          page,
          limit: 10,
        });
        if (!active) return;
        setAreas(res.data);
        setMeta(res.meta);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load service areas.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    fetchAreas();
    return () => {
      active = false;
    };
  }, [search, statusFilter, page]);

  const handleToggleStatus = async (area: ServiceArea) => {
    setBusyId(area.id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await updateServiceAreaStatus(area.id, !area.isActive);
      setAreas((prev) =>
        prev.map((item) => (item.id === area.id ? updated : item)),
      );
      setSuccessMessage(
        `${updated.name} has been ${updated.isActive ? "activated" : "deactivated"}.`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Failed to update service area status.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const openEditDialog = (area: ServiceArea) => {
    setEditing(area);
    setEditName(area.name);
    setEditCity(area.city);
    setEditDistrict(area.district);
    setEditDescription(area.description ?? "");
    setErrorMessage(null);
  };

  const handleEditSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;

    if (
      editName.trim().length < 2 ||
      editCity.trim().length < 2 ||
      editDistrict.trim().length < 2
    ) {
      setErrorMessage("Name, city, and district must be at least 2 characters.");
      return;
    }

    setIsSavingEdit(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await updateServiceArea(editing.id, {
        name: editName.trim(),
        city: editCity.trim(),
        district: editDistrict.trim(),
        ...(editDescription.trim()
          ? { description: editDescription.trim() }
          : {}),
      });
      setAreas((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditing(null);
      setSuccessMessage(`Service area "${updated.name}" updated successfully.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update service area.",
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setBusyId(deleting.id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await deleteServiceArea(deleting.id);
      setAreas((prev) => prev.filter((a) => a.id !== deleting.id));
      setSuccessMessage(`Service area "${deleting.name}" deleted.`);
      setDeleting(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete service area.",
      );
      setDeleting(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Service Areas</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage cities, districts, and neighborhoods covered by CleanBangla.
          </p>
        </div>
        <Link href="/admin/areas/create">
          <Button className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700">
            <Plus className="h-4 w-4" />
            Add Service Area
          </Button>
        </Link>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by area, city, or district..."
            value={search}
            onChange={(e) => {
              setPage(1);
              setSearch(e.target.value);
            }}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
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

      {isLoading ? (
        <Card>
          <CardContent className="flex items-center justify-center py-12 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading service areas...
          </CardContent>
        </Card>
      ) : areas.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No service areas match your search or filter.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {areas.map((area) => {
            const isBusy = busyId === area.id;
            return (
              <Card key={area.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <MapPin className="h-4 w-4 text-emerald-600" />
                      {area.name}
                    </CardTitle>
                    <Badge
                      variant={area.isActive ? "default" : "destructive"}
                      className={
                        area.isActive
                          ? "bg-emerald-600 text-white hover:bg-emerald-600"
                          : ""
                      }
                    >
                      {area.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  <CardDescription>
                    {area.city}, {area.district}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {area.description && (
                    <p className="text-sm text-muted-foreground">
                      {area.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(area)}
                      disabled={isBusy}
                      className="gap-1.5"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleStatus(area)}
                      disabled={isBusy}
                      className="gap-1.5"
                    >
                      <Power className="h-3.5 w-3.5" />
                      {area.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setDeleting(area)}
                      disabled={isBusy}
                      className="gap-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-4 text-sm">
          <span className="text-muted-foreground">
            Page {meta.page} of {meta.totalPages} ({meta.total} total)
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Edit Dialog */}
      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => !open && setEditing(null)}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Service Area</DialogTitle>
            <DialogDescription>
              Update service area name, city, district, or notes.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-area-name">Area Name</Label>
              <Input
                id="edit-area-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                disabled={isSavingEdit}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-area-city">City</Label>
                <Input
                  id="edit-area-city"
                  value={editCity}
                  onChange={(e) => setEditCity(e.target.value)}
                  disabled={isSavingEdit}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-area-district">District</Label>
                <Input
                  id="edit-area-district"
                  value={editDistrict}
                  onChange={(e) => setEditDistrict(e.target.value)}
                  disabled={isSavingEdit}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-area-desc">Description (optional)</Label>
              <Textarea
                id="edit-area-desc"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                disabled={isSavingEdit}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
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
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Service Area</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete{" "}
              <strong>{deleting?.name}</strong>? Service areas referenced by
              collection requests cannot be deleted and should be deactivated
              instead.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleting(null)}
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
