"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Power,
  Search,
  Trash2,
  Upload,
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
  deleteWasteCategory,
  listAdminCategories,
  updateWasteCategory,
  updateWasteCategoryStatus,
  uploadCategoryImage,
} from "@/services/wasteCategory.service";
import type { PaginationMeta, WasteCategory } from "@/types/wasteCategory";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export function CategoriesListClient() {
  const [categories, setCategories] = useState<WasteCategory[]>([]);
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
  const [editing, setEditing] = useState<WasteCategory | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editAcceptedWaste, setEditAcceptedWaste] = useState("");
  const [editImage, setEditImage] = useState("");
  const [editImagePublicId, setEditImagePublicId] = useState<
    string | undefined
  >(undefined);
  const [isUploadingEditImg, setIsUploadingEditImg] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Delete confirmation dialog state
  const [deleting, setDeleting] = useState<WasteCategory | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchCategories() {
      try {
        const res = await listAdminCategories({
          search: search.trim() || undefined,
          isActive: statusFilter === "all" ? undefined : statusFilter,
          page,
          limit: 10,
        });
        if (!active) return;
        setCategories(res.data);
        setMeta(res.meta);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load categories.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    fetchCategories();
    return () => {
      active = false;
    };
  }, [search, statusFilter, page]);

  const handleToggleStatus = async (cat: WasteCategory) => {
    setBusyId(cat.id);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await updateWasteCategoryStatus(cat.id, !cat.isActive);
      setCategories((prev) =>
        prev.map((item) => (item.id === cat.id ? updated : item)),
      );
      setSuccessMessage(
        `${updated.name} has been ${updated.isActive ? "activated" : "deactivated"}.`,
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update category status.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const openEditDialog = (cat: WasteCategory) => {
    setEditing(cat);
    setEditName(cat.name);
    setEditDescription(cat.description);
    setEditPrice(String(cat.pricePerKg));
    setEditAcceptedWaste(cat.acceptedWaste.join(", "));
    setEditImage(cat.image);
    setEditImagePublicId(undefined);
    setErrorMessage(null);
  };

  const handleEditImageChange = async (file?: File) => {
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setErrorMessage(
        "Invalid image format. Allowed: JPEG, PNG, WebP, or AVIF.",
      );
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setErrorMessage("Image file size must not exceed 5 MB.");
      return;
    }

    setIsUploadingEditImg(true);
    setErrorMessage(null);
    try {
      const uploaded = await uploadCategoryImage(file);
      setEditImage(uploaded.url);
      setEditImagePublicId(uploaded.publicId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to upload image.",
      );
    } finally {
      setIsUploadingEditImg(false);
    }
  };

  const handleEditSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;

    const priceNum = Number(editPrice);
    const wasteItems = editAcceptedWaste
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (editName.trim().length < 2) {
      setErrorMessage("Category name must be at least 2 characters.");
      return;
    }
    if (editDescription.trim().length < 5) {
      setErrorMessage("Description must be at least 5 characters.");
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setErrorMessage("Price per kg must be a positive number.");
      return;
    }
    if (wasteItems.length === 0) {
      setErrorMessage("Please provide at least one accepted waste item.");
      return;
    }

    setIsSavingEdit(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      const updated = await updateWasteCategory(editing.id, {
        name: editName.trim(),
        description: editDescription.trim(),
        pricePerKg: priceNum,
        acceptedWaste: wasteItems,
        image: editImage.trim(),
        ...(editImagePublicId ? { imagePublicId: editImagePublicId } : {}),
      });
      setCategories((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      setEditing(null);
      setSuccessMessage(`Category "${updated.name}" updated successfully.`);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update category.",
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
      await deleteWasteCategory(deleting.id);
      setCategories((prev) => prev.filter((c) => c.id !== deleting.id));
      setSuccessMessage(`Category "${deleting.name}" deleted.`);
      setDeleting(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to delete category.",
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
          <h1 className="text-3xl font-bold tracking-tight">
            Waste Categories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage recyclable waste categories, accepted items, and pricing per
            kilogram.
          </p>
        </div>
        <Link href="/admin/categories/create">
          <Button className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700">
            <Plus className="h-4 w-4" />
            Add Category
          </Button>
        </Link>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search categories or accepted waste..."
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
            Loading waste categories...
          </CardContent>
        </Card>
      ) : categories.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No waste categories match your search or filter.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {categories.map((cat) => {
            const isBusy = busyId === cat.id;
            return (
              <Card key={cat.id} className="flex flex-col justify-between">
                <CardHeader className="space-y-3">
                  <div className="flex items-start gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={cat.image}
                      alt={cat.name}
                      className="h-16 w-16 shrink-0 rounded-md border border-border object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle className="truncate text-lg">
                          {cat.name}
                        </CardTitle>
                        <Badge
                          variant={cat.isActive ? "default" : "destructive"}
                          className={
                            cat.isActive
                              ? "bg-emerald-600 text-white hover:bg-emerald-600"
                              : ""
                          }
                        >
                          {cat.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm font-medium text-emerald-700 dark:text-emerald-400">
                        ৳{cat.pricePerKg.toFixed(2)} / kg
                      </p>
                    </div>
                  </div>
                  <CardDescription className="line-clamp-2">
                    {cat.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {cat.acceptedWaste.map((item) => (
                      <Badge key={item} variant="secondary" className="text-xs">
                        {item}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(cat)}
                      disabled={isBusy}
                      className="gap-1.5"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleStatus(cat)}
                      disabled={isBusy}
                      className="gap-1.5"
                    >
                      <Power className="h-3.5 w-3.5" />
                      {cat.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setDeleting(cat)}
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
            <DialogTitle>Edit Waste Category</DialogTitle>
            <DialogDescription>
              Update category details, accepted waste items, or pricing.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-cat-name">Category Name</Label>
              <Input
                id="edit-cat-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                disabled={isSavingEdit}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-cat-desc">Description</Label>
              <Textarea
                id="edit-cat-desc"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                disabled={isSavingEdit}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-cat-price">Price per kg (BDT)</Label>
                <Input
                  id="edit-cat-price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  disabled={isSavingEdit}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-cat-waste">
                  Accepted Waste (comma-separated)
                </Label>
                <Input
                  id="edit-cat-waste"
                  value={editAcceptedWaste}
                  onChange={(e) => setEditAcceptedWaste(e.target.value)}
                  disabled={isSavingEdit}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-cat-image">Category Image</Label>
              <div className="flex items-center gap-3">
                <Input
                  id="edit-cat-image"
                  value={editImage}
                  onChange={(e) => setEditImage(e.target.value)}
                  disabled={isSavingEdit || isUploadingEditImg}
                  required
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 py-2 text-xs font-medium hover:bg-accent">
                  <Upload className="h-3.5 w-3.5" />
                  {isUploadingEditImg ? "Uploading..." : "Upload"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    disabled={isUploadingEditImg || isSavingEdit}
                    onChange={(e) => handleEditImageChange(e.target.files?.[0])}
                  />
                </label>
              </div>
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
                disabled={isSavingEdit || isUploadingEditImg}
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
            <DialogTitle>Delete Waste Category</DialogTitle>
            <DialogDescription>
              Are you sure you want to permanently delete{" "}
              <strong>{deleting?.name}</strong>? Categories used in collection
              requests cannot be deleted and should be deactivated instead.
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
