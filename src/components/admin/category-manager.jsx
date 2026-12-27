"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { FolderPlus, ImagePlus, Loader2, Pencil, Plus, Power, Search, Trash2 } from "lucide-react";
import {
  createAdminCategory,
  deleteAdminCategory,
  getAdminCategories,
  setAdminCategoryActive,
  updateAdminCategory,
  uploadAdminImage,
} from "@/lib/admin.js";
import {
  ADMIN_PANEL_CLASS,
  AdminErrorState,
  AdminPagination,
  AdminStateCard,
  AdminTableSkeleton,
  ConfirmDialog,
} from "@/components/admin/admin-shared.jsx";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.jsx";
import {
  Form,
  FormControl,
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

const categorySchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  description: z.string().trim().max(1000),
  image: z.union([z.literal(""), z.string().trim().url("Must be a valid URL")]),
});

const emptyValues = { name: "", description: "", image: "" };

export function CategoryManager() {
  const [categories, setCategories] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [toggling, setToggling] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef(null);

  const form = useForm({
    resolver: zodResolver(categorySchema),
    defaultValues: emptyValues,
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminCategories({
        ...(filter === "all" ? {} : { isActive: filter }),
        ...(query ? { q: query } : {}),
        page,
        limit: 10,
      });
      setCategories(data?.categories || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err.message || "Unable to load categories.");
    } finally {
      setLoading(false);
    }
  }, [filter, page, query]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    form.reset(emptyValues);
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (category) => {
    form.reset({
      name: category.name || "",
      description: category.description || "",
      image: category.image || "",
    });
    setEditing(category);
    setFormOpen(true);
  };

  const onSubmit = async (values) => {
    setBusy(true);
    try {
      if (editing) {
        await updateAdminCategory(editing.id, values);
        toast.success("Category updated.");
      } else {
        await createAdminCategory(values);
        toast.success("Category created.");
      }
      setFormOpen(false);
      setEditing(null);
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to save category.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async () => {
    if (!toggling) return;
    setBusy(true);
    try {
      await setAdminCategoryActive(toggling.id, !toggling.isActive);
      toast.success(toggling.isActive ? "Category deactivated." : "Category activated.");
      setToggling(null);
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to update category status.");
    } finally {
      setBusy(false);
    }
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB.");
      return;
    }
    setUploading(true);
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || "").split(",")[1] || "");
        reader.onerror = () => reject(new Error("Unable to read this image."));
        reader.readAsDataURL(file);
      });
      const url = await uploadAdminImage({ image: base64, name: file.name });
      if (!url) throw new Error("Upload did not return an image URL.");
      form.setValue("image", url, { shouldValidate: true });
      toast.success("Image uploaded.");
    } catch (err) {
      toast.error(err.message || "Unable to upload image.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      await deleteAdminCategory(deleting.id);
      toast.success("Category deleted.");
      setDeleting(null);
      await load();
    } catch (err) {
      toast.error(err.message || "Unable to delete category.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className={ADMIN_PANEL_CLASS}>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <FolderPlus className="size-5" /> Categories
          </CardTitle>
          <CardDescription>
            Organize the marketplace. Categories used by listings can be
            deactivated but not deleted.
          </CardDescription>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <div className="relative sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              aria-label="Search categories"
              placeholder="Search categories"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
          <Select
            value={filter}
            onValueChange={(value) => {
              setFilter(value);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-36" aria-label="Filter categories by status">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="true">Active</SelectItem>
              <SelectItem value="false">Inactive</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={openCreate}>
            <Plus className="size-4" /> New category
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {loading ? (
          <AdminTableSkeleton columns={5} />
        ) : error ? (
          <AdminErrorState message={error} onRetry={() => void load()} />
        ) : categories.length === 0 ? (
          <AdminStateCard
            title="No categories found"
            description="Create a category to get started."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Image</th>
                  <th className="py-2 pr-4 font-medium">Description</th>
                  <th className="py-2 pr-4 font-medium">Listings</th>
                  <th className="py-2 pr-4 font-medium">Status</th>
                  <th className="py-2 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => (
                  <tr key={category.id} className="border-b last:border-0">
                    <td className="py-3 pr-4 font-medium">{category.name}</td>
                    <td className="py-3 pr-4">
                      {category.image ? (
                        <img
                          src={category.image}
                          alt={category.name}
                          className="size-10 rounded-md object-cover"
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="max-w-xs truncate py-3 pr-4 text-muted-foreground">
                      {category.description || "—"}
                    </td>
                    <td className="py-3 pr-4">{category.listingCount}</td>
                    <td className="py-3 pr-4">
                      <Badge variant={category.isActive ? "default" : "secondary"}>
                        {category.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </td>
                    <td className="py-3">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${category.name}`}
                          onClick={() => openEdit(category)}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={
                            category.isActive
                              ? `Deactivate ${category.name}`
                              : `Activate ${category.name}`
                          }
                          onClick={() => setToggling(category)}
                        >
                          <Power className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${category.name}`}
                          onClick={() => setDeleting(category)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AdminPagination pagination={pagination} onPageChange={setPage} />
      </CardContent>

      <Dialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit category" : "New category"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Update the category details below."
                : "Add a new category to the marketplace."}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Electronics" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea rows={3} placeholder="What belongs here?" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="image"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Category image (optional)</FormLabel>
                    <div className="flex flex-wrap items-center gap-2">
                      <FormControl>
                        <Input
                          className="min-w-48 flex-1"
                          placeholder="https://example.com/image.jpg"
                          {...field}
                        />
                      </FormControl>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/jpeg,image/png,image/gif,image/webp"
                        className="hidden"
                        onChange={handleImageUpload}
                        aria-label="Upload category image"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={uploading}
                        onClick={() => fileRef.current?.click()}
                      >
                        {uploading ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <ImagePlus className="size-4" />
                        )}
                        Upload
                      </Button>
                    </div>
                    {field.value ? (
                      <img
                        src={field.value}
                        alt="Category preview"
                        className="mt-2 size-16 rounded-md border object-cover"
                      />
                    ) : null}
                    <FormMessage />
                  </FormItem>
                )}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setFormOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? "Saving..." : editing ? "Save changes" : "Create category"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(toggling)}
        onOpenChange={(open) => !open && setToggling(null)}
        title={toggling?.isActive ? "Deactivate category?" : "Activate category?"}
        description={
          toggling?.isActive
            ? `"${toggling?.name}" will be hidden from public browsing. Existing listings stay linked.`
            : `"${toggling?.name}" will be visible in public browsing again.`
        }
        confirmLabel={toggling?.isActive ? "Deactivate" : "Activate"}
        onConfirm={handleToggle}
        pending={busy}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete category?"
        description={`"${deleting?.name}" will be permanently removed. Categories with listings cannot be deleted.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        pending={busy}
      />
    </Card>
  );
}
