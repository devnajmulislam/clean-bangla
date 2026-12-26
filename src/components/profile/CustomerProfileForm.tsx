"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  Save,
  User as UserIcon,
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
import {
  getMyProfile,
  updateMyProfile,
  uploadMyAvatar,
} from "@/services/user.service";
import type { UserProfile } from "@/types/user";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

interface CustomerProfileFormProps {
  title?: string;
  description?: string;
}

export function CustomerProfileForm({
  title = "Customer Profile",
  description = "Update your name, phone number, and profile photo. Email, role, and account status are read-only.",
}: CustomerProfileFormProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const data = await getMyProfile();
        if (!active) return;
        setProfile(data);
        setName(data.name ?? "");
        setPhone(data.phone ?? "");
      } catch (err) {
        if (!active) return;
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load profile.",
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const validate = (): string | null => {
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      return "Full name must be at least 2 characters.";
    }
    if (
      trimmedPhone.length > 0 &&
      (trimmedPhone.length < 6 ||
        trimmedPhone.length > 20 ||
        !/^[+\d\s()-]+$/.test(trimmedPhone))
    ) {
      return "Please enter a valid phone number (6-20 characters).";
    }
    return null;
  };

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setErrorMessage(
        "Invalid image format. Please choose a JPEG, PNG, WebP, or AVIF file.",
      );
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setErrorMessage("Image file size must not exceed 5 MB.");
      return;
    }

    setIsUploadingAvatar(true);
    try {
      const updated = await uploadMyAvatar(file);
      setProfile(updated);
      setSuccessMessage("Profile image updated successfully.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to upload profile image.",
      );
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const validationError = validate();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSaving(true);
    try {
      const payload: { name: string; phone?: string } = {
        name: name.trim(),
      };
      if (phone.trim()) {
        payload.phone = phone.trim();
      }

      const updated = await updateMyProfile(payload);
      setProfile(updated);
      setName(updated.name ?? "");
      setPhone(updated.phone ?? "");
      setSuccessMessage("Profile updated successfully.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update profile.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="w-full max-w-2xl">
        <CardContent className="flex items-center justify-center py-12 text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Loading your profile...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          {profile && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary">{profile.role}</Badge>
              <Badge
                variant={profile.isActive ? "default" : "destructive"}
                className={
                  profile.isActive
                    ? "bg-emerald-600 text-white hover:bg-emerald-600"
                    : ""
                }
              >
                {profile.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          )}
        </div>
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

          {/* Profile Image */}
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-muted/20 p-4">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-background">
              {profile?.image ? (
                <Image
                  src={profile.image}
                  alt={profile.name || "Profile avatar"}
                  fill
                  unoptimized
                  sizes="64px"
                  className="object-cover"
                />
              ) : (
                <UserIcon className="h-7 w-7 text-muted-foreground" />
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="profile-avatar" className="text-sm font-medium">
                Profile Photo
              </Label>
              <div className="flex items-center gap-2">
                <label
                  htmlFor="profile-avatar"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium shadow-xs transition hover:bg-accent ${
                    isUploadingAvatar ? "pointer-events-none opacity-50" : ""
                  }`}
                >
                  {isUploadingAvatar ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isUploadingAvatar ? "Uploading..." : "Upload Photo"}
                  </span>
                </label>
                <input
                  id="profile-avatar"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleAvatarChange}
                  disabled={isUploadingAvatar}
                  className="sr-only"
                />
                <span className="text-xs text-muted-foreground">
                  JPEG, PNG, WebP, or AVIF (max 5 MB)
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-name">Full Name</Label>
            <Input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSaving}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-email">Email (read-only)</Label>
            <Input
              id="profile-email"
              type="email"
              value={profile?.email ?? ""}
              readOnly
              disabled
              className="bg-muted"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="profile-phone">Phone Number</Label>
            <Input
              id="profile-phone"
              type="tel"
              placeholder="+880 1700-000000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={isSaving}
            />
          </div>
        </CardContent>

        <CardFooter className="flex justify-end">
          <Button
            type="submit"
            disabled={isSaving || !profile}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {isSaving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Changes
              </>
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
