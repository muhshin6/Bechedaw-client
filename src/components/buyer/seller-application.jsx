"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Store,
} from "lucide-react";
import {
  APPLICATION_STATUS_META,
  cancelCurrentSellerApplication,
  getCurrentSellerApplication,
  submitSellerApplication,
} from "@/lib/applications.js";
import { ConfirmDialog } from "@/components/admin/admin-shared.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";

const applicationSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(120),
  businessDescription: z
    .string()
    .trim()
    .min(10, "Business description must be at least 10 characters")
    .max(2000),
  nidOrDocument: z
    .string()
    .trim()
    .min(3, "NID or document must be at least 3 characters")
    .max(120),
});

const emptyValues = {
  businessName: "",
  businessDescription: "",
  nidOrDocument: "",
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};

export function SellerApplicationPanel() {
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const cancelRequestInFlight = useRef(false);

  const form = useForm({
    resolver: zodResolver(applicationSchema),
    defaultValues: emptyValues,
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setApplication(await getCurrentSellerApplication());
    } catch (err) {
      setError(err.message || "Unable to load your seller application.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const created = await submitSellerApplication(values);
      setApplication(created);
      setShowForm(false);
      form.reset(emptyValues);
      toast.success("Seller application submitted for review.");
    } catch (err) {
      toast.error(err.message || "Unable to submit your application.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelApplication = async () => {
    if (application?.status !== "pending" || cancelRequestInFlight.current) return;
    cancelRequestInFlight.current = true;
    setCancelling(true);
    try {
      await cancelCurrentSellerApplication();
      setCancelDialogOpen(false);
      toast.success("Seller application cancelled.");
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to cancel your application.");
    } finally {
      cancelRequestInFlight.current = false;
      setCancelling(false);
    }
  };

  const status = application?.status;
  const canApply = !application || status === "rejected";
  const meta = APPLICATION_STATUS_META[status];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Store className="size-5" /> Become a Seller
        </CardTitle>
        <CardDescription>
          Apply to list your own items. Your account stays a buyer while your
          application is under review.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {loading ? (
          <div className="space-y-2" role="status" aria-label="Loading application">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : error ? (
          <div className="flex flex-wrap items-center gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm">
            <AlertCircle className="size-5 text-destructive" />
            <span className="flex-1">{error}</span>
            <Button variant="outline" size="sm" onClick={() => void load()}>
              <RefreshCw className="size-4" /> Try again
            </Button>
          </div>
        ) : application ? (
          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium">{application.businessName}</span>
              <Badge variant={meta?.variant || "outline"}>
                {meta?.label || status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {application.businessDescription}
            </p>
            <p className="text-xs text-muted-foreground">
              Submitted {formatDate(application.createdAt)}
            </p>
            {application.reviewedAt ? (
              <p className="text-xs text-muted-foreground">
                Reviewed {formatDate(application.reviewedAt)}
              </p>
            ) : null}

            {status === "pending" ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock3 className="size-4" />
                  Your application is pending review. You cannot publish listings yet.
                </p>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  disabled={cancelling}
                  onClick={() => setCancelDialogOpen(true)}
                >
                  Cancel application
                </Button>
              </div>
            ) : null}
            {status === "rejected" ? (
              <p className="text-sm text-muted-foreground">
                Your application was not approved. You may submit a new one below.
              </p>
            ) : null}
            {status === "approved" ? (
              <p className="flex flex-wrap items-center gap-2 text-sm text-emerald-700">
                <CheckCircle2 className="size-4" />
                Your account is now a seller.
                <Link href="/dashboard/seller" className="font-medium underline">
                  Open seller dashboard
                </Link>
              </p>
            ) : null}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            You have not applied to sell yet. Tell us about your business to get
            started.
          </p>
        )}

        {!loading && !error && canApply ? (
          showForm ? (
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4 border-t pt-4"
                noValidate
              >
                <FormField
                  control={form.control}
                  name="businessName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business name</FormLabel>
                      <FormControl>
                        <Input placeholder="My marketplace shop" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="businessDescription"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Business description</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={3}
                          placeholder="What do you plan to sell?"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="nidOrDocument"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>NID or supporting document</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter your document reference" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={submitting}>
                    {submitting ? "Submitting..." : "Submit application"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={submitting}
                    onClick={() => setShowForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Form>
          ) : (
            <Button onClick={() => setShowForm(true)}>
              {status === "rejected" ? "Apply again" : "Apply to sell"}
            </Button>
          )
        ) : null}
      </CardContent>

      <ConfirmDialog
        open={cancelDialogOpen}
        onOpenChange={(open) => !cancelling && setCancelDialogOpen(open)}
        title="Cancel seller application?"
        description="Your pending application will be removed. You can apply again later."
        confirmLabel="Cancel application"
        destructive
        onConfirm={handleCancelApplication}
        pending={cancelling}
      />
    </Card>
  );
}
