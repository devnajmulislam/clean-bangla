"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createWasteCategory,
  uploadCategoryImage,
} from "@/services/wasteCategory.service";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

export function CreateCategoryForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [pricePerKg, setPricePerKg] = useState("");
  const [acceptedWasteText, setAcceptedWasteText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imagePublicId, setImagePublicId] = useState<string | undefined>(
    undefined,
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    setErrorMessage(null);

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

    setIsUploading(true);
    try {
      const uploaded = await uploadCategoryImage(file);
      setImageUrl(uploaded.url);
      setImagePublicId(uploaded.publicId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Image upload failed.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const priceNum = Number(pricePerKg);
    const acceptedWaste = acceptedWasteText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (name.trim().length < 2) {
      setErrorMessage("Category name must be at least 2 characters.");
      return;
    }
    if (description.trim().length < 5) {
      setErrorMessage("Description must be at least 5 characters.");
      return;
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setErrorMessage("Price per kg must be a positive number.");
      return;
    }
    if (acceptedWaste.length === 0) {
      setErrorMessage("Please enter at least one accepted waste item.");
      return;
    }
    if (!imageUrl.trim()) {
      setErrorMessage("Category image is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      await createWasteCategory({
        name: name.trim(),
        description: description.trim(),
        pricePerKg: priceNum,
        acceptedWaste,
        image: imageUrl.trim(),
        ...(imagePublicId ? { imagePublicId } : {}),
      });
      setSuccessMessage("Waste category created successfully!");
      router.push("/admin/categories");
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to create category.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/admin/categories"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Waste Categories
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Waste Category</CardTitle>
          <CardDescription>
            Add a new recyclable waste category with accepted items, pricing,
            and an uploaded image.
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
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

            <div className="space-y-2">
              <Label htmlFor="cat-name">Category Name</Label>
              <Input
                id="cat-name"
                placeholder="e.g. Plastics"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea
                id="cat-desc"
                placeholder="Describe what types of waste belong in this category..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isSubmitting}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="cat-price">Price per kg (BDT)</Label>
                <Input
                  id="cat-price"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="e.g. 25"
                  value={pricePerKg}
                  onChange={(e) => setPricePerKg(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="cat-waste">
                  Accepted Waste (comma-separated)
                </Label>
                <Input
                  id="cat-waste"
                  placeholder="PET bottles, HDPE containers"
                  value={acceptedWasteText}
                  onChange={(e) => setAcceptedWasteText(e.target.value)}
                  disabled={isSubmitting}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cat-image-url">Category Image</Label>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Input
                  id="cat-image-url"
                  type="url"
                  placeholder="Upload an image or paste a valid URL"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  disabled={isUploading || isSubmitting}
                  required
                />
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent">
                  {isUploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Upload Image
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    className="hidden"
                    disabled={isUploading || isSubmitting}
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                  />
                </label>
              </div>
              {imageUrl && (
                <div className="pt-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageUrl}
                    alt="Category preview"
                    className="h-24 w-24 rounded-md border border-border object-cover"
                  />
                </div>
              )}
            </div>
          </CardContent>

          <CardFooter className="flex justify-end gap-2">
            <Link href="/admin/categories">
              <Button type="button" variant="outline" disabled={isSubmitting}>
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Category"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
