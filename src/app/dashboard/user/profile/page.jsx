"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowLeft, Camera, MapPin, Mail, Phone, Store, Trash2 } from "lucide-react";
import { useSession } from "@/components/auth/session-provider.jsx";
import { LoadingState } from "@/components/auth/role-guard.jsx";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.jsx";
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form.jsx";
import { Input } from "@/components/ui/input.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import { updateProfile, updateSellerProfile, uploadProfileImage } from "@/lib/auth.js";
import { roleCanAccessDashboard } from "@/lib/dashboard-routing.js";

const businessNameSchema = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters.")
    .max(120, "Business name must be 120 characters or fewer."),
]);

const businessDescriptionSchema = z.union([
  z.literal(""),
  z
    .string()
    .trim()
    .min(10, "Business description must be at least 10 characters.")
    .max(2000, "Business description must be 2000 characters or fewer."),
]);

const profileSchema = z.object({
  businessName: businessNameSchema,
  businessDescription: businessDescriptionSchema,
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  phone: z.string().trim().max(30, "Phone number must be 30 characters or fewer."),
  address: z.string().trim().max(300, "Address must be 300 characters or fewer."),
  profileImage: z.union([
    z.literal(""),
    z
      .string()
      .trim()
      .url("Enter a valid image URL.")
      .refine((value) => value.startsWith("https://"), "Image URL must use HTTPS."),
  ]),
});

const defaultValues = {
  businessName: "",
  businessDescription: "",
  name: "",
  phone: "",
  address: "",
  profileImage: "",
};

export default function UserProfilePage() {
  const { user, status, refresh } = useSession();
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef(null);

  const form = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues,
  });

  useEffect(() => {
    if (status !== "authenticated" || !user) return;
    form.reset({
      businessName: user.businessName || "",
      businessDescription: user.businessDescription || "",
      name: user.name || "",
      phone: user.phone || "",
      address: user.address || "",
      profileImage: user.profileImage || "",
    });
  }, [status, user, form]);

  if (status !== "authenticated" || !user) return <LoadingState label="Loading profile..." />;

  const isSeller = roleCanAccessDashboard(user.role, "seller");
  const previewImage = form.watch("profileImage");
  const initials = (form.watch("name") || user.name || "U").charAt(0).toUpperCase();
  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })
    : "—";

  const handleImageFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB.");
      return;
    }

    setUploadingImage(true);
    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Could not read this image."));
        reader.readAsDataURL(file);
      });
      const image = dataUrl.slice(dataUrl.indexOf(",") + 1);
      const result = await uploadProfileImage({ image, name: file.name });
      if (!result?.image?.url) throw new Error("Image upload did not return a URL.");
      form.setValue("profileImage", result.image.url, {
        shouldValidate: true,
        shouldDirty: true,
      });
      toast.success("Profile image uploaded. Save your changes to apply it.");
    } catch (error) {
      toast.error(error.message || "Unable to upload profile image.");
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const onSubmit = async (values) => {
    const dirtyFields = form.formState.dirtyFields;
    const payload = Object.fromEntries(
      Object.entries(values).filter(([key]) => dirtyFields[key])
    );
    if (!Object.keys(payload).length) {
      toast.info("No changes to save.");
      return;
    }

    const businessFields = Object.fromEntries(
      Object.entries(payload).filter(([key]) =>
        ["businessName", "businessDescription"].includes(key)
      )
    );
    const personalFields = Object.fromEntries(
      Object.entries(payload).filter(
        ([key]) => !["businessName", "businessDescription"].includes(key)
      )
    );

    setSaving(true);
    try {
      const requests = [];
      if (Object.keys(businessFields).length) requests.push(updateSellerProfile(businessFields));
      if (Object.keys(personalFields).length) requests.push(updateProfile(personalFields));
      await Promise.all(requests);
      await refresh();
      form.reset(values);
      toast.success("Profile updated successfully.");
    } catch (error) {
      toast.error(error.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
            Account settings
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-brand-ink sm:text-3xl">
            Profile management
          </h1>
          <p className="text-sm text-muted-foreground">
            View your account details and keep your profile information up to date.
          </p>
        </div>
        <Button asChild variant="outline" className="rounded-xl border-brand-border-mint text-brand-ink">
          <Link href="/dashboard">
            <ArrowLeft className="size-4" /> Back to dashboard
          </Link>
        </Button>
      </div>

      <Card className="rounded-2xl border-brand-border-mint">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar className="size-20 border-2 border-brand-border-mint bg-brand-green-soft text-xl font-semibold text-brand-green">
            {previewImage ? <AvatarImage src={previewImage} alt={user.name || "Profile"} /> : null}
            <AvatarFallback className="bg-brand-green-soft text-xl font-semibold text-brand-green">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-xl text-brand-ink">{user.name || "Bechedaw member"}</CardTitle>
              <Badge variant="secondary" className="capitalize">
                {user.role || "buyer"}
              </Badge>
              {user.sellerStatus ? (
                <Badge variant="outline" className="capitalize">
                  Seller: {user.sellerStatus}
                </Badge>
              ) : null}
            </div>
            <CardDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="size-3.5" /> {user.email || "—"}
              </span>
              <span>Member since {memberSince}</span>
            </CardDescription>
            {isSeller ? (
              <div className="max-w-lg rounded-xl border border-brand-border-mint bg-brand-green-softer px-3.5 py-2.5 text-sm">
                <p className="flex items-center gap-1.5 font-semibold text-brand-ink">
                  <Store className="size-4 text-brand-green" />
                  {form.watch("businessName") || user.businessName || "Your business"}
                </p>
                {form.watch("businessDescription") || user.businessDescription ? (
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">
                    {form.watch("businessDescription") || user.businessDescription}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 border-t border-border pt-5 text-sm text-muted-foreground sm:grid-cols-2">
          <span className="inline-flex items-center gap-2">
            <Phone className="size-4 text-brand-green" />
            {user.phone || "No phone number added"}
          </span>
          <span className="inline-flex items-center gap-2">
            <MapPin className="size-4 text-brand-green" />
            {user.address || "No address added"}
          </span>
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-brand-border-mint">
        <CardHeader>
          <CardTitle className="text-lg text-brand-ink">Edit profile</CardTitle>
          <CardDescription>
            {isSeller
              ? "Manage your business details, photo, phone number, and address."
              : "Your name, photo, phone number, and address are visible to people you trade with."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
              <div className="space-y-3 rounded-xl border border-dashed border-brand-border-mint bg-brand-green-softer p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/gif,image/webp"
                    onChange={handleImageFile}
                    className="sr-only"
                    aria-label="Choose a profile photo"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    disabled={uploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl border-brand-border-mint bg-card text-brand-ink hover:bg-brand-green-soft"
                  >
                    <Camera className="size-4" />
                    {uploadingImage ? "Uploading..." : "Upload photo"}
                  </Button>
                  {previewImage ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() =>
                        form.setValue("profileImage", "", { shouldValidate: true, shouldDirty: true })
                      }
                      className="rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="size-4" /> Remove photo
                    </Button>
                  ) : null}
                </div>
                <p className="text-xs text-muted-foreground">JPEG, PNG, GIF, or WebP up to 5 MB.</p>
              </div>

              <FormField
                control={form.control}
                name="profileImage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Profile image URL</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        type="url"
                        placeholder="https://example.com/photo.jpg"
                        className="rounded-xl"
                      />
                    </FormControl>
                    <FormDescription>
                      Upload a photo above or paste a direct HTTPS image URL.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {isSeller ? (
                <>
                  <FormField
                    control={form.control}
                    name="businessName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Business name</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Your shop or business name"
                            className="rounded-xl"
                          />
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
                            {...field}
                            rows={4}
                            placeholder="Tell buyers what your business offers"
                            className="rounded-xl"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </>
              ) : null}

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Your name" className="rounded-xl" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone number</FormLabel>
                    <FormControl>
                      <Input {...field} type="tel" placeholder="+880 1XXX-XXXXXX" className="rounded-xl" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        rows={3}
                        placeholder="City, area, and street address"
                        className="rounded-xl"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => form.reset()}
                  className="rounded-xl border-brand-border-mint text-brand-ink"
                >
                  Reset
                </Button>
                <Button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="rounded-xl bg-primary px-6 text-primary-foreground hover:bg-primary-hover"
                >
                  {saving ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </main>
  );
}
