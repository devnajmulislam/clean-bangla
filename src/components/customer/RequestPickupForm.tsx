"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
  applyWasteImageUrlChange,
  createPickupSubmissionCoordinator,
  MIN_PICKUP_WEIGHT_KG,
  resetFileInputElement,
  resolveWasteImageSubmissionPayload,
  roundWeightTo2Decimals,
  validatePickupImageUrl,
  validateWasteWeightInput,
} from "@/lib/customer-pickup";
import { validateImageFile } from "@/lib/image-validation";
import {
  createCollectionRequest,
  listPublicCategories,
  listPublicServiceAreas,
  uploadWasteImage,
} from "@/services/collectionRequest.service";
import type { CollectionRequest } from "@/types/collectionRequest";
import type { ServiceArea } from "@/types/serviceArea";
import type { WasteCategory } from "@/types/wasteCategory";

const PICKUP_TIME_SLOTS = [
  "09:00 AM - 12:00 PM",
  "12:00 PM - 03:00 PM",
  "03:00 PM - 06:00 PM",
];

function getTodayDateString(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function RequestPickupForm() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);

  const [categories, setCategories] = useState<WasteCategory[]>([]);
  const [areas, setAreas] = useState<ServiceArea[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(true);

  // Step 1: categoryId -> weight string
  const [selectedWeights, setSelectedWeights] = useState<Record<string, string>>(
    {},
  );

  // Step 2: address
  const [addressDetails, setAddressDetails] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [serviceAreaId, setServiceAreaId] = useState("");

  // Step 3: schedule & optional details
  const [preferredPickupDate, setPreferredPickupDate] = useState(
    getTodayDateString(),
  );
  const [preferredPickupTime, setPreferredPickupTime] = useState(
    PICKUP_TIME_SLOTS[0],
  );
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [description, setDescription] = useState("");
  const [wasteImage, setWasteImage] = useState("");
  const [uploadedWasteImageUrl, setUploadedWasteImageUrl] = useState("");
  const [wasteImagePublicId, setWasteImagePublicId] = useState<
    string | undefined
  >(undefined);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedRequest, setSubmittedRequest] =
    useState<CollectionRequest | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [submissionCoordinator] = useState(() =>
    createPickupSubmissionCoordinator((payload, options) =>
      createCollectionRequest(payload, options),
    ),
  );

  const invalidateDraftSubmissionKey = () => {
    submissionCoordinator.invalidateKey();
  };

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      try {
        const [cats, serviceAreas] = await Promise.all([
          listPublicCategories(),
          listPublicServiceAreas(),
        ]);
        if (!active) return;
        setCategories(cats);
        setAreas(serviceAreas);
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Failed to load categories and service areas.",
        );
      } finally {
        if (active) setIsLoadingOptions(false);
      }
    }

    void loadOptions();
    return () => {
      active = false;
    };
  }, []);

  const toggleCategory = (catId: string) => {
    setErrorMessage(null);
    invalidateDraftSubmissionKey();
    setSelectedWeights((prev) => {
      if (catId in prev) {
        const next = { ...prev };
        delete next[catId];
        return next;
      }
      return { ...prev, [catId]: "1" };
    });
  };

  const selectedItems = categories
    .filter((cat) => cat.id in selectedWeights)
    .map((cat) => {
      const parsed = validateWasteWeightInput(
        selectedWeights[cat.id] ?? "",
        cat.name,
      );
      const validWeight = parsed.ok ? parsed.weight : 0;
      const estimatedFee = Number((validWeight * cat.pricePerKg).toFixed(2));
      return {
        category: cat,
        rawWeight: selectedWeights[cat.id] ?? "",
        weight: validWeight,
        estimatedFee,
      };
    });

  const totalEstimatedWeight = roundWeightTo2Decimals(
    selectedItems.reduce((sum, i) => sum + i.weight, 0),
  );
  const totalEstimatedFee = Number(
    selectedItems.reduce((sum, i) => sum + i.estimatedFee, 0).toFixed(2),
  );

  const selectedArea = areas.find((a) => a.id === serviceAreaId);

  const handleAreaSelect = (areaId: string) => {
    invalidateDraftSubmissionKey();
    setServiceAreaId(areaId);
    const area = areas.find((a) => a.id === areaId);
    if (area) {
      if (!city.trim()) setCity(area.city);
      if (!district.trim()) setDistrict(area.district);
    }
  };

  const handleImageUpload = async (file?: File) => {
    if (!file) {
      resetFileInputElement(fileInputRef.current);
      return;
    }

    setErrorMessage(null);

    const validationError = validateImageFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      resetFileInputElement(fileInputRef.current);
      return;
    }

    setIsUploadingImage(true);
    try {
      const uploaded = await uploadWasteImage(file);
      invalidateDraftSubmissionKey();
      setWasteImage(uploaded.url);
      setUploadedWasteImageUrl(uploaded.url);
      setWasteImagePublicId(uploaded.publicId);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to upload waste image.",
      );
    } finally {
      setIsUploadingImage(false);
      resetFileInputElement(fileInputRef.current);
    }
  };

  const handleManualImageChange = (nextUrl: string) => {
    invalidateDraftSubmissionKey();
    const updated = applyWasteImageUrlChange(
      nextUrl,
      uploadedWasteImageUrl,
      wasteImagePublicId,
    );
    setWasteImage(updated.wasteImage);
    setWasteImagePublicId(updated.wasteImagePublicId);
    if (!updated.wasteImagePublicId) {
      setUploadedWasteImageUrl("");
    }
  };

  const handleClearImage = () => {
    invalidateDraftSubmissionKey();
    setErrorMessage(null);
    setWasteImage("");
    setUploadedWasteImageUrl("");
    setWasteImagePublicId(undefined);
    resetFileInputElement(fileInputRef.current);
  };

  const validateStep = (targetStep: number): string | null => {
    if (targetStep === 1) {
      if (selectedItems.length === 0) {
        return "Please select at least one waste category.";
      }
      for (const item of selectedItems) {
        const result = validateWasteWeightInput(
          item.rawWeight,
          item.category.name,
        );
        if (!result.ok) {
          return result.error;
        }
      }
    }
    if (targetStep === 2) {
      if (addressDetails.trim().length < 5) {
        return "Please enter detailed pickup address (at least 5 characters).";
      }
      if (city.trim().length < 2 || district.trim().length < 2) {
        return "City and district are required.";
      }
      if (!serviceAreaId) {
        return "Please select an active service area.";
      }
    }
    if (targetStep === 3) {
      if (!preferredPickupDate || preferredPickupDate < getTodayDateString()) {
        return "Preferred pickup date cannot be in the past.";
      }
      if (!preferredPickupTime.trim()) {
        return "Please select a preferred pickup time.";
      }
      const imageError = validatePickupImageUrl(wasteImage);
      if (imageError) {
        return imageError;
      }
    }
    return null;
  };

  const handleNext = () => {
    if (isUploadingImage || isSubmitting) return;
    const err = validateStep(step);
    if (err) {
      setErrorMessage(err);
      return;
    }
    setErrorMessage(null);
    setStep((prev) => Math.min(4, prev + 1) as 1 | 2 | 3 | 4);
  };

  const handleSubmit = async () => {
    if (isUploadingImage || submissionCoordinator.isInFlight()) {
      return;
    }

    setErrorMessage(null);
    for (const s of [1, 2, 3]) {
      const err = validateStep(s);
      if (err) {
        setErrorMessage(err);
        return;
      }
    }

    const imagePayload = resolveWasteImageSubmissionPayload(
      wasteImage,
      uploadedWasteImageUrl,
      wasteImagePublicId,
    );

    const payload = {
      wasteItems: selectedItems.map((i) => ({
        categoryId: i.category.id,
        estimatedWeight: i.weight,
      })),
      pickupAddress: {
        addressDetails: addressDetails.trim(),
        city: city.trim(),
        district: district.trim(),
        serviceAreaId,
      },
      preferredPickupDate,
      preferredPickupTime,
      ...(specialInstructions.trim()
        ? { specialInstructions: specialInstructions.trim() }
        : {}),
      ...(description.trim() ? { description: description.trim() } : {}),
      ...imagePayload,
    };

    setIsSubmitting(true);
    try {
      const outcome = await submissionCoordinator.submit(payload);
      if (outcome.status === "submitted") {
        setSubmittedRequest(outcome.result);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Failed to submit pickup request.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedRequest) {
    return (
      <Card className="mx-auto max-w-2xl">
        <CardHeader>
          <div className="flex items-center gap-2 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
            <CardTitle>Pickup Request Submitted!</CardTitle>
          </div>
          <CardDescription>
            Your waste collection request has been created and is awaiting
            review.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="rounded-md border border-border bg-muted/40 p-4">
            <p className="text-xs text-muted-foreground">Request Number</p>
            <p className="font-mono text-lg font-bold">
              {submittedRequest.requestNumber}
            </p>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total Estimated Weight</span>
            <span className="font-medium">
              {submittedRequest.estimatedTotalWeight} kg
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total Estimated Fee</span>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              ৳{submittedRequest.estimatedTotalFee.toFixed(2)}
            </span>
          </div>
        </CardContent>
        <CardFooter className="flex flex-wrap gap-3">
          <Link href={`/dashboard/requests/${submittedRequest.id}`}>
            <Button className="bg-emerald-600 text-white hover:bg-emerald-700">
              View Request Details
            </Button>
          </Link>
          <Link href="/dashboard/requests">
            <Button variant="outline">All My Requests</Button>
          </Link>
        </CardFooter>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          Request Waste Pickup
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Step {step} of 4 —{" "}
          {step === 1
            ? "Select Waste Categories"
            : step === 2
              ? "Pickup Address"
              : step === 3
                ? "Pickup Schedule"
                : "Review & Submit"}
        </p>
      </div>

      {/* Stepper indicator */}
      <div className="grid grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((num) => (
          <div
            key={num}
            className={`h-2 rounded-full ${
              num <= step ? "bg-emerald-600" : "bg-muted"
            }`}
          />
        ))}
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

      {isLoadingOptions ? (
        <Card>
          <CardContent className="flex items-center justify-center py-12 text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading categories and service areas...
          </CardContent>
        </Card>
      ) : (
        <Card>
          {step === 1 && (
            <>
              <CardHeader>
                <CardTitle>Step 1: Select Waste Categories</CardTitle>
                <CardDescription>
                  Choose one or more active categories and enter the estimated
                  weight (kg).
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {categories.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No active waste categories are currently available.
                  </p>
                ) : (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {categories.map((cat) => {
                      const isSelected = cat.id in selectedWeights;
                      const weightVal = selectedWeights[cat.id] ?? "";
                      const parsed = validateWasteWeightInput(
                        weightVal,
                        cat.name,
                      );
                      const fee =
                        isSelected && parsed.ok
                          ? (parsed.weight * cat.pricePerKg).toFixed(2)
                          : "0.00";

                      return (
                        <div
                          key={cat.id}
                          className={`min-w-0 rounded-lg border p-4 transition-colors ${
                            isSelected
                              ? "border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/20"
                              : "border-border"
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={cat.image}
                              alt={cat.name}
                              className="h-14 w-14 shrink-0 rounded-md border border-border object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="min-w-0 flex-1 break-words [overflow-wrap:anywhere] font-semibold">
                                  {cat.name}
                                </h3>
                                <Badge variant="secondary" className="shrink-0">
                                  ৳{cat.pricePerKg}/kg
                                </Badge>
                              </div>
                              <p className="mt-1 line-clamp-2 break-words text-xs text-muted-foreground">
                                {cat.description}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant={isSelected ? "default" : "outline"}
                              disabled={isSubmitting}
                              onClick={() => toggleCategory(cat.id)}
                              className={
                                isSelected
                                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                  : ""
                              }
                            >
                              {isSelected ? "Selected" : "Select"}
                            </Button>

                            {isSelected && (
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  step="0.01"
                                  min={MIN_PICKUP_WEIGHT_KG}
                                  max={5000}
                                  value={weightVal}
                                  disabled={isSubmitting}
                                  onChange={(e) => {
                                    invalidateDraftSubmissionKey();
                                    setSelectedWeights((prev) => ({
                                      ...prev,
                                      [cat.id]: e.target.value,
                                    }));
                                  }}
                                  className="h-8 w-24 text-sm"
                                  aria-label={`Estimated weight for ${cat.name}`}
                                />
                                <span className="text-xs text-muted-foreground">
                                  kg (৳{fee})
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </>
          )}

          {step === 2 && (
            <>
              <CardHeader>
                <CardTitle>Step 2: Pickup Address</CardTitle>
                <CardDescription>
                  Select an active service area and provide your pickup address.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="service-area">Service Area</Label>
                  <select
                    id="service-area"
                    value={serviceAreaId}
                    disabled={isSubmitting}
                    onChange={(e) => handleAreaSelect(e.target.value)}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="">Select an active service area</option>
                    {areas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name} ({area.city}, {area.district})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address-details">Address Details</Label>
                  <Textarea
                    id="address-details"
                    placeholder="House/Flat no, Road, Block, Landmark..."
                    value={addressDetails}
                    disabled={isSubmitting}
                    onChange={(e) => {
                      invalidateDraftSubmissionKey();
                      setAddressDetails(e.target.value);
                    }}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="pickup-city">City</Label>
                    <Input
                      id="pickup-city"
                      placeholder="e.g. Dhaka"
                      value={city}
                      disabled={isSubmitting}
                      onChange={(e) => {
                        invalidateDraftSubmissionKey();
                        setCity(e.target.value);
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pickup-district">District</Label>
                    <Input
                      id="pickup-district"
                      placeholder="e.g. Dhaka"
                      value={district}
                      disabled={isSubmitting}
                      onChange={(e) => {
                        invalidateDraftSubmissionKey();
                        setDistrict(e.target.value);
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </>
          )}

          {step === 3 && (
            <>
              <CardHeader>
                <CardTitle>Step 3: Pickup Schedule &amp; Notes</CardTitle>
                <CardDescription>
                  Choose your preferred date, time slot, and optional details.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="pickup-date">Preferred Pickup Date</Label>
                    <Input
                      id="pickup-date"
                      type="date"
                      min={getTodayDateString()}
                      value={preferredPickupDate}
                      disabled={isSubmitting}
                      onChange={(e) => {
                        invalidateDraftSubmissionKey();
                        setPreferredPickupDate(e.target.value);
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="pickup-time">Preferred Time Slot</Label>
                    <select
                      id="pickup-time"
                      value={preferredPickupTime}
                      disabled={isSubmitting}
                      onChange={(e) => {
                        invalidateDraftSubmissionKey();
                        setPreferredPickupTime(e.target.value);
                      }}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {PICKUP_TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="special-instructions">
                    Special Instructions (optional)
                  </Label>
                  <Textarea
                    id="special-instructions"
                    placeholder="Gate code, call on arrival, floor number..."
                    value={specialInstructions}
                    disabled={isSubmitting}
                    onChange={(e) => {
                      invalidateDraftSubmissionKey();
                      setSpecialInstructions(e.target.value);
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="waste-desc">
                    Waste Description (optional)
                  </Label>
                  <Textarea
                    id="waste-desc"
                    placeholder="Brief description of the waste items..."
                    value={description}
                    disabled={isSubmitting}
                    onChange={(e) => {
                      invalidateDraftSubmissionKey();
                      setDescription(e.target.value);
                    }}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="waste-image">Waste Image (optional)</Label>
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <Input
                      id="waste-image"
                      type="url"
                      placeholder="Optional image URL or upload file"
                      value={wasteImage}
                      onChange={(e) => handleManualImageChange(e.target.value)}
                      disabled={isUploadingImage || isSubmitting}
                    />
                    <label
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border border-input bg-background px-3 py-2 text-xs font-medium hover:bg-accent ${
                        isUploadingImage || isSubmitting
                          ? "pointer-events-none opacity-50"
                          : "cursor-pointer"
                      }`}
                    >
                      <Upload className="h-3.5 w-3.5" />
                      {isUploadingImage ? "Uploading..." : "Upload"}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        className="hidden"
                        disabled={isUploadingImage || isSubmitting}
                        onChange={(e) => {
                          const selectedFile = e.target.files?.[0];
                          e.target.value = "";
                          void handleImageUpload(selectedFile);
                        }}
                      />
                    </label>
                    {(wasteImage || wasteImagePublicId) && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isUploadingImage || isSubmitting}
                        onClick={handleClearImage}
                        aria-label="Remove uploaded or entered waste image"
                        className="shrink-0 gap-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Allowed formats: JPEG, PNG, WebP, or AVIF (max 4 MB).
                  </p>
                </div>
              </CardContent>
            </>
          )}

          {step === 4 && (
            <>
              <CardHeader>
                <CardTitle>Step 4: Review &amp; Submit</CardTitle>
                <CardDescription>
                  Verify your waste items, pickup address, and schedule. Final
                  prices are calculated securely by the server.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="space-y-2 rounded-md border border-border p-4">
                  <h3 className="font-semibold">Selected Waste Categories</h3>
                  {selectedItems.map((item) => (
                    <div
                      key={item.category.id}
                      className="flex flex-wrap justify-between gap-2 text-xs sm:text-sm"
                    >
                      <span className="min-w-0 break-words">
                        {item.category.name} ({item.weight} kg × ৳
                        {item.category.pricePerKg}/kg)
                      </span>
                      <span className="shrink-0 font-medium">
                        ৳{item.estimatedFee.toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-border pt-2 font-semibold">
                    <span>Total Estimated ({totalEstimatedWeight} kg)</span>
                    <span className="text-emerald-700 dark:text-emerald-400">
                      ৳{totalEstimatedFee.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1 rounded-md border border-border p-4">
                  <h3 className="font-semibold">Pickup Address</h3>
                  <p className="text-muted-foreground">{addressDetails}</p>
                  <p className="text-muted-foreground">
                    {selectedArea?.name}, {city}, {district}
                  </p>
                </div>

                <div className="space-y-1 rounded-md border border-border p-4">
                  <h3 className="font-semibold">Schedule</h3>
                  <p className="text-muted-foreground">
                    {preferredPickupDate} · {preferredPickupTime}
                  </p>
                  {specialInstructions && (
                    <p className="text-xs text-muted-foreground">
                      Notes: {specialInstructions}
                    </p>
                  )}
                </div>
              </CardContent>
            </>
          )}

          <CardFooter className="flex justify-between">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1 || isSubmitting || isUploadingImage}
              onClick={() => {
                setErrorMessage(null);
                setStep((prev) => Math.max(1, prev - 1) as 1 | 2 | 3 | 4);
              }}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            {step < 4 ? (
              <Button
                type="button"
                disabled={isUploadingImage || isSubmitting}
                onClick={handleNext}
                className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  void handleSubmit();
                }}
                disabled={isSubmitting || isUploadingImage}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Pickup Request"
                )}
              </Button>
            )}
          </CardFooter>
        </Card>
      )}
    </div>
  );
}
