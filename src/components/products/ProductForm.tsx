"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ImageUploader } from "@/components/media/ImageUploader";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Card } from "@/components/ui/Display";
import { Field, Input, Select, Switch, Textarea } from "@/components/ui/Form";
import { useSubscription } from "@/lib/hooks";
import { subscribeCategories } from "@/lib/services/categories";
import { createProduct, updateProduct } from "@/lib/services/products";
import { getErrorMessage } from "@/lib/utils";
import type { Category, Product, ProductInput } from "@/types";

type FormErrors = Partial<Record<"title" | "description" | "images" | "minQuantity" | "price", string>>;

const EMPTY_PRODUCT: ProductInput = {
  title: "",
  description: "",
  images: [],
  categoryId: null,
  minQuantity: null,
  price: null,
  featured: false,
  visible: true,
};

function validate(input: ProductInput): FormErrors {
  const errors: FormErrors = {};
  if (input.title.trim().length < 2) errors.title = "Enter a product title.";
  else if (input.title.trim().length > 120) errors.title = "Keep the title under 120 characters.";
  if (input.description.trim().length < 10) errors.description = "Add a short description (at least 10 characters).";
  if (input.images.length === 0) errors.images = "Upload at least one image.";
  if (input.minQuantity !== null && (!Number.isInteger(input.minQuantity) || input.minQuantity < 1)) {
    errors.minQuantity = "Enter a whole number, or leave empty.";
  }
  if (input.price !== null && (!Number.isFinite(input.price) || input.price <= 0)) {
    errors.price = "Enter a price above zero, or leave empty.";
  }
  return errors;
}

/**
 * Create / edit form for a product.
 * Fields: images, title, description, category, minimum quantity, price, visibility and featured flag.
 */
export function ProductForm({ product }: { product?: Product }) {
  const router = useRouter();
  const isEditing = Boolean(product);
  const { data: categories } = useSubscription<Category[]>(subscribeCategories, []);

  const [values, setValues] = useState<ProductInput>(
    product
      ? {
          title: product.title,
          description: product.description,
          images: product.images,
          categoryId: product.categoryId,
          minQuantity: product.minQuantity,
          price: product.price,
          featured: product.featured,
          visible: product.visible,
        }
      : EMPTY_PRODUCT,
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const update = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) =>
    setValues((previous) => ({ ...previous, [key]: value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setIsSaving(true);
    try {
      if (product) {
        await updateProduct(product, values, categories);
        toast.success("Product updated.");
      } else {
        await createProduct(values, categories);
        toast.success("Product created.");
      }
      router.push("/products");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save the product."));
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="flex flex-col gap-6">
        <Card className="p-6">
          <h2 className="mb-4 text-sm font-bold">Images</h2>
          <ImageUploader
            folder="products"
            value={values.images}
            onChange={(images) => update("images", images)}
            invalid={Boolean(errors.images)}
          />
          {errors.images && <p className="mt-2 text-[13px] text-red-600">{errors.images}</p>}
        </Card>

        <Card className="flex flex-col gap-5 p-6">
          <h2 className="text-sm font-bold">Details</h2>
          <Field label="Title" htmlFor="title" error={errors.title} required>
            <Input
              id="title"
              value={values.title}
              onChange={(event) => update("title", event.target.value)}
              placeholder="e.g. Engraved Brass Desk Clock"
              invalid={Boolean(errors.title)}
              maxLength={120}
            />
          </Field>
          <Field
            label="About this product"
            htmlFor="description"
            error={errors.description}
            hint="Materials, dimensions, customisation options. Line breaks are preserved on the website."
            required
          >
            <Textarea
              id="description"
              rows={8}
              value={values.description}
              onChange={(event) => update("description", event.target.value)}
              invalid={Boolean(errors.description)}
              maxLength={5000}
            />
          </Field>
        </Card>
      </div>

      <div className="flex flex-col gap-6">
        <Card className="flex flex-col gap-5 p-6">
          <h2 className="text-sm font-bold">Publishing</h2>
          <Switch
            checked={values.visible}
            onChange={(checked) => update("visible", checked)}
            label="Visible on website"
            description="Hidden products stay saved but are not listed."
          />
          <Switch
            checked={values.featured}
            onChange={(checked) => update("featured", checked)}
            label="Featured"
            description="Shown in the homepage “Featured” section."
          />
        </Card>

        <Card className="flex flex-col gap-5 p-6">
          <h2 className="text-sm font-bold">Organisation</h2>
          <Field
            label="Category"
            htmlFor="category"
            hint={categories.length === 0 ? "Create categories under Categories." : undefined}
          >
            <Select
              id="category"
              value={values.categoryId ?? ""}
              onChange={(event) => update("categoryId", event.target.value || null)}
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Minimum order quantity" htmlFor="moq" error={errors.minQuantity} hint="Optional. Shown on the product.">
            <Input
              id="moq"
              type="number"
              min={1}
              inputMode="numeric"
              value={values.minQuantity ?? ""}
              onChange={(event) =>
                update("minQuantity", event.target.value === "" ? null : Number.parseInt(event.target.value, 10))
              }
              invalid={Boolean(errors.minQuantity)}
            />
          </Field>
          <Field label="Starting price (₹)" htmlFor="price" error={errors.price} hint="Optional. Shown as “From ₹…” per unit.">
            <Input
              id="price"
              type="number"
              min={1}
              step="any"
              inputMode="decimal"
              value={values.price ?? ""}
              onChange={(event) => update("price", event.target.value === "" ? null : Number(event.target.value))}
              invalid={Boolean(errors.price)}
            />
          </Field>
        </Card>

        <div className="flex gap-2 lg:sticky lg:top-6">
          <Link href="/products" className={buttonStyles({ variant: "secondary", className: "flex-1" })}>
            Cancel
          </Link>
          <Button type="submit" isLoading={isSaving} className="flex-1">
            {isEditing ? "Save changes" : "Create product"}
          </Button>
        </div>
      </div>
    </form>
  );
}
