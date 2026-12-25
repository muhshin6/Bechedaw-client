"use client";

import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button.jsx";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";
import {
  CONDITION_OPTIONS,
  createSellerListing,
  getCategories,
  uploadSellerImage,
  updateSellerListing,
} from "@/lib/listings.js";

const isImgBBViewerUrl = (value) => {
  try {
    return ["ibb.co", "www.ibb.co", "ibb.co.com", "www.ibb.co.com"].includes(
      new URL(value).hostname.toLowerCase()
    );
  } catch {
    return false;
  }
};

const isSafeImageUrl = (value) => {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      Boolean(parsed.hostname) &&
      !parsed.username &&
      !parsed.password
    );
  } catch {
    return false;
  }
};

const urlSchema = z
  .string()
  .trim()
  .max(2048, "Image URL is too long")
  .url("Enter a valid image URL (e.g. https://...)")
  .refine(isSafeImageUrl, "Image URL must use HTTPS without credentials")
  .refine(
    (value) => !isImgBBViewerUrl(value),
    "ImgBB share links do not display as images. Upload the file or use its direct i.ibb.co URL."
  );

const listingFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Title must be at least 3 characters.")
    .max(120, "Title cannot exceed 120 characters."),
  description: z
    .string()
    .trim()
    .max(2000, "Description cannot exceed 2000 characters.")
    .default(""),
  price: z.coerce
    .number({ invalid_type_error: "Enter a valid price." })
    .positive("Price must be greater than 0."),
  categoryId: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Select a category."),
  condition: z.enum(["new", "like-new", "used", "refurbished"], {
    message: "Select item condition.",
  }),
  location: z
    .string()
    .trim()
    .max(120, "Location cannot exceed 120 characters.")
    .default(""),
  images: z
    .array(urlSchema)
    .max(10, "At most 10 images allowed.")
    .default([]),
});

export function ListingForm({
  listing = null,
  categories: initialCategories,
  onSuccess,
  onCancel,
}) {
  const isEditing = Boolean(listing);
  const [categories, setCategories] = useState(initialCategories || []);
  const [loadingCategories, setLoadingCategories] = useState(!initialCategories);
  const [imageDraft, setImageDraft] = useState("");
  const [imageError, setImageError] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const uploadInputRef = useRef(null);

  const form = useForm({
    resolver: zodResolver(listingFormSchema),
    defaultValues: {
      title: listing?.title || "",
      description: listing?.description || "",
      price: listing?.price ?? "",
      categoryId: String(listing?.categoryId || listing?.category?.id || ""),
      condition: listing?.condition || "used",
      location: listing?.location || "",
      images: Array.isArray(listing?.images) ? listing.images : [],
    },
  });

  useEffect(() => {
    if (initialCategories) {
      setCategories(initialCategories);
      setLoadingCategories(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const loaded = await getCategories();
        if (!cancelled) setCategories(loaded);
      } catch (err) {
        if (!cancelled) toast.error(err.message || "Unable to load categories.");
      } finally {
        if (!cancelled) setLoadingCategories(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialCategories]);

  const images = form.watch("images");

  const handleAddImage = () => {
    const trimmed = imageDraft.trim();
    if (!trimmed) return;

    const parsed = urlSchema.safeParse(trimmed);
    if (!parsed.success) {
      setImageError(parsed.error.issues[0]?.message || "Invalid URL.");
      return;
    }

    if (images.length >= 10) {
      setImageError("Maximum 10 images allowed.");
      return;
    }

    if (images.includes(parsed.data)) {
      setImageError("Image URL already added.");
      return;
    }

    form.setValue("images", [...images, parsed.data], { shouldValidate: true });
    setImageDraft("");
    setImageError("");
  };

  const handleRemoveImage = (index) => {
    form.setValue(
      "images",
      images.filter((_, idx) => idx !== index),
      { shouldValidate: true }
    );
  };

  const handleUploadImage = async (file) => {
    if (!file) return;
    setImageError("");

    if (!file.type.startsWith("image/")) {
      setImageError("Choose an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError("Image must be smaller than 5 MB.");
      return;
    }
    if (images.length >= 10) {
      setImageError("Maximum 10 images allowed.");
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
      const url = await uploadSellerImage({ image, name: file.name });
      if (!url) throw new Error("ImgBB did not return an image URL.");
      if (form.getValues("images").includes(url)) {
        setImageError("Image is already added.");
        return;
      }

      form.setValue("images", [...form.getValues("images"), url], {
        shouldValidate: true,
      });
      toast.success("Image uploaded to ImgBB.");
    } catch (error) {
      setImageError(error.message || "Unable to upload image.");
    } finally {
      setUploadingImage(false);
      if (uploadInputRef.current) uploadInputRef.current.value = "";
    }
  };

  const onSubmit = async (values) => {
    const pendingDraft = imageDraft.trim();
    let finalImages = values.images;

    if (pendingDraft) {
      const parsed = urlSchema.safeParse(pendingDraft);
      if (!parsed.success) {
        setImageError(parsed.error.issues[0]?.message || "Invalid URL.");
        return;
      }
      if (!finalImages.includes(parsed.data) && finalImages.length < 10) {
        finalImages = [...finalImages, parsed.data];
      }
    }

    const payload = {
      title: values.title,
      description: values.description,
      price: values.price,
      categoryId: values.categoryId,
      condition: values.condition,
      location: values.location,
      images: finalImages,
    };

    try {
      const saved = isEditing
        ? await updateSellerListing(listing.id || listing._id, payload)
        : await createSellerListing(payload);

      toast.success(
        isEditing
          ? "Listing updated successfully."
          : "Listing created and submitted for admin approval."
      );
      onSuccess?.(saved);
    } catch (error) {
      toast.error(error.message || "Unable to save listing.");
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="e.g. MacBook Air M2 256GB" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="price"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Price (USD)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="250"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="condition"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Condition</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select condition" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CONDITION_OPTIONS.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="categoryId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  value={field.value}
                  disabled={loadingCategories || categories.length === 0}
                >
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={
                          loadingCategories
                            ? "Loading categories..."
                            : categories.length === 0
                              ? "No active categories"
                              : "Select a category"
                        }
                      />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categories.map((category) => {
                      const catId = category.id || String(category._id);
                      return (
                        <SelectItem key={catId} value={catId}>
                          {category.name}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
                {!loadingCategories && categories.length === 0 ? (
                  <FormDescription>
                    No active categories. Ask an admin to create or activate a category.
                  </FormDescription>
                ) : null}
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Location</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Dhaka, Banani" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  rows={4}
                  placeholder="Describe item condition, included accessories, and pickup/delivery details."
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="images"
          render={() => (
            <FormItem>
              <FormLabel>Image URLs</FormLabel>
              <div className="flex gap-2">
                <Input
                  type="url"
                  placeholder="https://example.com/photo.jpg"
                  value={imageDraft}
                  onChange={(e) => {
                    setImageDraft(e.target.value);
                    if (imageError) setImageError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddImage();
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={handleAddImage}>
                  <ImagePlus className="size-4" />
                  Add
                </Button>
              </div>
              <FormDescription>
                Add a direct image URL or upload images to ImgBB. Share-page links (ibb.co/...) will not display. The first image is the cover photo.
              </FormDescription>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={uploadInputRef}
                  className="hidden"
                  type="file"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={(event) => void handleUploadImage(event.target.files?.[0])}
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={uploadingImage || images.length >= 10}
                  onClick={() => uploadInputRef.current?.click()}
                >
                  {uploadingImage ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Upload className="size-4" />
                  )}
                  {uploadingImage ? "Uploading..." : "Upload to ImgBB"}
                </Button>
                <span className="text-xs text-muted-foreground">JPEG, PNG, GIF or WebP; up to 5 MB</span>
              </div>
              {imageError ? (
                <p className="text-sm text-destructive">{imageError}</p>
              ) : null}
              <FormMessage />

              {images.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {images.map((url, index) => (
                    <li
                      key={`${url}-${index}`}
                      className="flex items-center justify-between gap-2 rounded-md border bg-muted/40 px-3 py-1.5 text-xs"
                    >
                      <span className="truncate">{url}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Remove image ${index + 1}`}
                        onClick={() => handleRemoveImage(index)}
                      >
                        <Trash2 className="size-3.5 text-destructive" />
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </FormItem>
          )}
        />

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          {onCancel ? (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {isEditing ? "Saving..." : "Creating..."}
              </>
            ) : isEditing ? (
              "Save changes"
            ) : (
              "Create listing"
            )}
          </Button>
        </div>
      </form>
    </Form>
  );
}
