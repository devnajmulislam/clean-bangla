"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Truck,
  User as UserIcon,
} from "lucide-react";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { Badge } from "@/components/ui/badge";
import { CleanBanglaLogo } from "@/components/brand/CleanBanglaLogo";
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
import { authClient } from "@/lib/auth-client";
import { resolveLoginErrorMessage } from "@/lib/auth-errors";
import type { DemoRoleCardMeta, DemoRoleKey } from "@/lib/demo-accounts";
import { fetchDemoRoleCredentials } from "@/lib/demo-client";
import { getDashboardPathByRole } from "@/lib/roles";

const DEFAULT_DEMO_ROLES: DemoRoleCardMeta[] = [
  {
    role: "ADMIN",
    title: "Admin",
    description: "Platform & demo request oversight",
    available: false,
  },
  {
    role: "OPERATOR",
    title: "Operator",
    description: "Pickup scheduling & recycling",
    available: false,
  },
  {
    role: "CUSTOMER",
    title: "Customer",
    description: "Pickup requests & payment tracking",
    available: false,
  },
];

function getRoleCardIcon(role: DemoRoleKey) {
  switch (role) {
    case "ADMIN":
      return <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
    case "OPERATOR":
      return <Truck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
    case "CUSTOMER":
      return <UserIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />;
  }
}

interface LoginFormProps {
  demoRoles?: DemoRoleCardMeta[];
}

export function LoginForm({ demoRoles = DEFAULT_DEMO_ROLES }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingDemoRole, setLoadingDemoRole] = useState<DemoRoleKey | null>(
    null,
  );
  const [selectedDemoRole, setSelectedDemoRole] = useState<DemoRoleKey | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const anyDemoAvailable = demoRoles.some((r) => r.available);

  const handleDemoCardClick = async (card: DemoRoleCardMeta) => {
    if (!card.available || isLoading || loadingDemoRole !== null) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setLoadingDemoRole(card.role);

    try {
      const credentials = await fetchDemoRoleCredentials(card.role);
      setEmail(credentials.email);
      setPassword(credentials.password);
      setSelectedDemoRole(card.role);
      setSuccessMessage(
        `${card.title} demo credentials filled. Review and click Sign In to continue.`,
      );
    } catch (err) {
      setSelectedDemoRole(null);
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to load demo credentials for this role.",
      );
    } finally {
      setLoadingDemoRole(null);
    }
  };

  const validate = (): string | null => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return "Please enter a valid email address.";
    }
    if (!password) {
      return "Password is required.";
    }
    return null;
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

    setIsLoading(true);
    try {
      const { data, error } = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(resolveLoginErrorMessage(error));
        return;
      }

      setSuccessMessage("Login successful! Redirecting...");

      const callbackUrl = searchParams.get("callbackUrl");
      const safeCallback =
        callbackUrl && callbackUrl.startsWith("/") && !callbackUrl.startsWith("//")
          ? callbackUrl
          : null;

      const userRole = (data?.user as Record<string, unknown> | undefined)?.role;
      const target =
        safeCallback ??
        getDashboardPathByRole(typeof userRole === "string" ? userRole : "CUSTOMER");

      router.push(target);
      router.refresh();
    } catch {
      setErrorMessage("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="space-y-1 text-center">
        <CleanBanglaLogo
          variant="crest"
          size="sm"
          showTagline
          className="mx-auto mb-2"
        />
        <CardTitle className="text-2xl font-bold">Welcome back</CardTitle>
        <CardDescription>
          Sign in to your CleanBangla account to manage waste collections.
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

          {/* Role-Based Demo Access Cards */}
          <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Demo Role Autofill
              </p>
              <span className="text-[11px] text-muted-foreground">
                Fills credentials only — click Sign In manually
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {demoRoles.map((card) => {
                const isSelected = selectedDemoRole === card.role;
                const isCardLoading = loadingDemoRole === card.role;
                return (
                  <button
                    key={card.role}
                    type="button"
                    disabled={
                      !card.available ||
                      isLoading ||
                      loadingDemoRole !== null
                    }
                    onClick={() => {
                      void handleDemoCardClick(card);
                    }}
                    className={`flex flex-col items-start gap-1 rounded-md border p-2.5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-600/40 disabled:cursor-not-allowed disabled:opacity-60 ${
                      isSelected
                        ? "border-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/30"
                        : "border-border bg-card hover:border-emerald-600/50 hover:bg-accent/50"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1.5">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        {isCardLoading ? (
                          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                        ) : (
                          getRoleCardIcon(card.role)
                        )}
                        {card.title}
                      </span>
                      <Badge
                        variant={card.available ? "secondary" : "outline"}
                        className="px-1.5 py-0 text-[10px]"
                      >
                        {card.available ? "Fill" : "Off"}
                      </Badge>
                    </div>
                    <span className="text-[11px] leading-tight text-muted-foreground">
                      {card.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {!anyDemoAvailable && (
              <p className="text-[11px] text-muted-foreground">
                Demo autofill is disabled until dedicated server-side demo
                accounts and environment variables are enabled by the
                administrator.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (selectedDemoRole) setSelectedDemoRole(null);
              }}
              disabled={isLoading}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (selectedDemoRole) setSelectedDemoRole(null);
                }}
                disabled={isLoading}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col space-y-4">
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
          <div className="relative w-full py-1">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">or</span>
            </div>
          </div>
          <GoogleSignInButton
            disabled={isLoading}
            callbackURL={searchParams.get("callbackUrl") ?? "/dashboard"}
            onError={(msg) => setErrorMessage(msg)}
          />
          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-medium text-emerald-600 hover:underline"
            >
              Create a Customer account
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
