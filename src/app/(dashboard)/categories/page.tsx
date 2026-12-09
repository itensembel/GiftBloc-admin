"use client";

import { useState, type FormEvent } from "react";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ImageUploader } from "@/components/media/ImageUploader";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorNotice, PageHeader } from "@/components/ui/Display";
import { Field, Input } from "@/components/ui/Form";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { PageLoader } from "@/components/ui/Spinner";
import { useSubscription } from "@/lib/hooks";
import { thumbnailUrl } from "@/lib/media";
import {
  countProductsInCategory,
  createCategory,
  deleteCategory,
  subscribeCategories,
  updateCategory,
} from "@/lib/services/categories";
import { getErrorMessage } from "@/lib/utils";
import type { Category, CategoryInput } from "@/types";

/** Categories group products on the website (filters + homepage tiles). */
export default function CategoriesPage() {
  const { data: categories, isLoading, error } = useSubscription<Category[]>(subscribeCategories, []);
  const [editing, setEditing] = useState<Category | "new" | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      // Prevent orphaned products: they must be moved to another category first.
      const productCount = await countProductsInCategory(pendingDelete.id);
      if (productCount > 0) {
        toast.error(
          `${productCount} product${productCount > 1 ? "s use" : " uses"} this category. Move ${productCount > 1 ? "them" : "it"} to another category first.`,
        );
        return;
      }
      await deleteCategory(pendingDelete);
      toast.success("Category deleted.");
      setPendingDelete(null);
    } catch (deleteError) {
      toast.error(getErrorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Categories"
        description="Group products for filtering and the homepage category tiles."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus className="h-4 w-4" /> Add category
          </Button>
        }
      />

      {error && <ErrorNotice error={error} />}

      {isLoading ? (
        <PageLoader />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-5 w-5" />}
          title="No categories yet"
          description="For example: Drinkware, Tech Accessories, Festive Hampers, Desk & Stationery."
          action={
            <Button onClick={() => setEditing("new")}>
              <Plus className="h-4 w-4" /> Add category
            </Button>
          }
        />
      ) : (
        <Card className="divide-y divide-line">
          {categories.map((category) => (
            <div key={category.id} className="flex items-center gap-4 p-4">
              <span className="h-12 w-16 shrink-0 overflow-hidden rounded-md bg-mist">
                {category.imageUrl && (
                  <img src={thumbnailUrl(category.imageUrl, 128)} alt="" className="h-full w-full object-cover" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{category.name}</p>
                <p className="text-[13px] text-muted">Display order {category.order}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setEditing(category)} aria-label="Edit" title="Edit" className="w-8 px-0">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPendingDelete(category)}
                aria-label="Delete"
                title="Delete"
                className="w-8 px-0 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </Card>
      )}

      {editing && (
        <CategoryFormModal
          category={editing === "new" ? null : editing}
          nextOrder={categories.reduce((max, item) => Math.max(max, item.order), 0) + 1}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete category?"
        message={
          <>
            <strong>{pendingDelete?.name}</strong> will be permanently deleted. Categories that still contain products
            cannot be deleted.
          </>
        }
        isLoading={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}

function CategoryFormModal({
  category,
  nextOrder,
  onClose,
}: {
  category: Category | null;
  nextOrder: number;
  onClose: () => void;
}) {
  const [values, setValues] = useState<CategoryInput>(
    category
      ? { name: category.name, imageUrl: category.imageUrl, imagePublicId: category.imagePublicId, order: category.order }
      : { name: "", imageUrl: null, imagePublicId: null, order: nextOrder },
  );
  const [nameError, setNameError] = useState<string>();
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (values.name.trim().length < 2) {
      setNameError("Enter a category name.");
      return;
    }
    setIsSaving(true);
    try {
      if (category) await updateCategory(category, values);
      else await createCategory(values);
      toast.success(category ? "Category updated." : "Category added.");
      onClose();
    } catch (error) {
      toast.error(getErrorMessage(error));
      setIsSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={category ? "Edit category" : "Add category"} size="sm">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <Field label="Name" htmlFor="category-name" error={nameError} required>
          <Input
            id="category-name"
            value={values.name}
            maxLength={60}
            invalid={Boolean(nameError)}
            onChange={(event) => setValues((previous) => ({ ...previous, name: event.target.value }))}
          />
        </Field>
        <Field label="Display order" htmlFor="category-order" hint="Lower numbers appear first.">
          <Input
            id="category-order"
            type="number"
            value={values.order}
            onChange={(event) =>
              setValues((previous) => ({ ...previous, order: Number.parseInt(event.target.value, 10) || 0 }))
            }
          />
        </Field>
        <div>
          <p className="mb-1.5 text-[13px] font-semibold">Tile image (optional)</p>
          <ImageUploader
            folder="categories"
            maxImages={1}
            aspect="wide"
            value={values.imageUrl ? [{ url: values.imageUrl, publicId: values.imagePublicId ?? "" }] : []}
            onChange={(images) =>
              setValues((previous) => ({
                ...previous,
                imageUrl: images[0]?.url ?? null,
                imagePublicId: images[0]?.publicId ?? null,
              }))
            }
          />
        </div>
        <div className="flex justify-end gap-2 border-t border-line pt-5">
          <Button variant="secondary" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSaving}>
            {category ? "Save" : "Add category"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
