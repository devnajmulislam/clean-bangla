"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Copy,
  Loader2,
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
import { createOperator } from "@/services/operator.service";
import type { CreateOperatorResponse } from "@/types/operator";

export function CreateOperatorForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdResult, setCreatedResult] =
    useState<CreateOperatorResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const validate = (): string | null => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      return "Full name must be at least 2 characters.";
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      return "Please enter a valid email address.";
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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setCreatedResult(null);
    setCopied(false);

    const validationError = validate();
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsLoading(true);
    try {
      const result = await createOperator({
        name: name.trim(),
        email: email.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      });
      setCreatedResult(result);
      setName("");
      setEmail("");
      setPhone("");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to create operator.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyPassword = async () => {
    if (!createdResult?.temporaryPassword) return;
    await navigator.clipboard.writeText(createdResult.temporaryPassword);
    setCopied(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/admin/operators"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Operators
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Operator</CardTitle>
          <CardDescription>
            Create a new OPERATOR account. Role is assigned automatically on the
            server, and a secure temporary password will be generated.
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

            {createdResult && (
              <div
                role="status"
                className="space-y-2 rounded-md border border-emerald-600/30 bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    Operator {createdResult.operator.name} (
                    {createdResult.operator.email}) created!
                  </span>
                </div>
                <p className="text-xs">
                  Share this one-time temporary password securely with the
                  operator:
                </p>
                <div className="flex items-center justify-between gap-2 rounded bg-background px-3 py-2 font-mono text-xs text-foreground">
                  <span>{createdResult.temporaryPassword}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyPassword}
                    className="h-7 gap-1 px-2 text-xs"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copied ? "Copied" : "Copy"}
                  </Button>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="op-name">Full Name</Label>
              <Input
                id="op-name"
                type="text"
                placeholder="e.g. Kamal Hossain"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="op-email">Email</Label>
              <Input
                id="op-email"
                type="email"
                placeholder="operator@cleanbangla.example"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="op-phone">Phone Number (optional)</Label>
              <Input
                id="op-phone"
                type="tel"
                placeholder="+880 1700-000000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={isLoading}
              />
            </div>
          </CardContent>

          <CardFooter className="flex justify-end gap-2">
            <Link href="/admin/operators">
              <Button type="button" variant="outline" disabled={isLoading}>
                Cancel
              </Button>
            </Link>
            <Button
              type="submit"
              disabled={isLoading}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Operator"
              )}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
