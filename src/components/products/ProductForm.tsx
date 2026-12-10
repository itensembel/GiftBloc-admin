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
import { DEFAULT_MARKUP_PERCENT, applyMarkup } from "@/lib/pricing";
import { saveProductCost } from "@/lib/services/productCosts";
import { createProduct, updateProduct } from "@/lib/services/products";
import { formatPrice, getErrorMessage } from "@/lib/utils";
import type {
  Category,
  Product,
  ProductCost,
  ProductCostInput,
  ProductInput,
} from "@/types";

type FormErrors = Partial<
  Record<
    | "title"
    | "description"
    | "images"
    | "minQuantity"
    | "price"
    | "supplierPrice"
    | "markupPercent",
    string
  >
>;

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

function validate(input: ProductInput, cost: ProductCostInput): FormErrors {
  const errors: FormErrors = {};
  if (input.title.trim().length < 2) errors.title = "Enter a product title.";
  else if (input.title.trim().length > 120)
    errors.title = "Keep the title under 120 characters.";
  if (input.description.trim().length < 10)
    errors.description = "Add a short description (at least 10 characters).";
  if (input.images.length === 0) errors.images = "Upload at least one image.";
  if (
    input.minQuantity !== null &&
    (!Number.isInteger(input.minQuantity) || input.minQuantity < 1)
  ) {
    errors.minQuantity = "Enter a whole number, or leave empty.";
  }
  if (
    input.price !== null &&
    (!Number.isFinite(input.price) || input.price <= 0)
  ) {
    errors.price = "Enter a price above zero, or leave empty.";
  }
  if (
    cost.supplierPrice !== null &&
    (!Number.isFinite(cost.supplierPrice) || cost.supplierPrice <= 0)
  ) {
    errors.supplierPrice = "Enter a price above zero, or leave empty.";
  }
  if (
    !Number.isFinite(cost.markupPercent) ||
    cost.markupPercent < 0 ||
    cost.markupPercent > 500
  ) {
    errors.markupPercent = "Enter a markup between 0 and 500%.";
  }
  return errors;
}

/**
 * Create / edit form for a product.
 * Fields: images, title, description, category, minimum quantity, pricing, visibility and featured flag.
 *
 * Pricing: enter the supplier price and the website price is calculated as
 * supplier price + markup (20% by default). The supplier price is stored in
 * the admin-only `productCosts` collection and never shown on the website.
 */
export function ProductForm({
  product,
  cost,
}: {
  product?: Product;
  cost?: ProductCost | null;
}) {
  const router = useRouter();
  const isEditing = Boolean(product);
  const { data: categories } = useSubscription<Category[]>(
    subscribeCategories,
    [],
  );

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
  const [costValues, setCostValues] = useState<ProductCostInput>({
    supplierPrice: cost?.supplierPrice ?? null,
    markupPercent: cost?.markupPercent ?? DEFAULT_MARKUP_PERCENT,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const update = <K extends keyof ProductInput>(
    key: K,
    value: ProductInput[K],
  ) => setValues((previous) => ({ ...previous, [key]: value }));

  const updateCost = <K extends keyof ProductCostInput>(
    key: K,
    value: ProductCostInput[K],
  ) => setCostValues((previous) => ({ ...previous, [key]: value }));

  // With a supplier price, the website price is always derived from it.
  const hasSupplierPrice =
    costValues.supplierPrice !== null && costValues.supplierPrice > 0;
  const derivedPrice =
    hasSupplierPrice && Number.isFinite(costValues.markupPercent)
      ? applyMarkup(
          costValues.supplierPrice as number,
          costValues.markupPercent,
        )
      : null;
  const websitePrice = hasSupplierPrice ? derivedPrice : values.price;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validate(values, costValues);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setIsSaving(true);
    const input: ProductInput = { ...values, price: websitePrice };
    try {
      let productId: string;
      if (product) {
        await updateProduct(product, input, categories);
        productId = product.id;
      } else {
        productId = await createProduct(input, categories);
      }

      // Save the private supplier price when one is set, or clear an old one.
      if (hasSupplierPrice || cost) {
        try {
          await saveProductCost(productId, costValues);
        } catch (costError) {
          toast.error(
            `Product saved, but the supplier price was not: ${getErrorMessage(costError)} ` +
              "Check that the latest Firestore rules are published.",
          );
          router.push("/products");
          return;
        }
      }
      toast.success(product ? "Product updated." : "Product created.");
      router.push("/products");
    } catch (error) {
      toast.error(getErrorMessage(error, "Could not save the product."));
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid gap-6 lg:grid-cols-[1fr_320px]"
    >
      <div className="flex flex-col gap-6">
        <Card className="p-6">
          <h2 className="mb-4 text-sm font-bold">Images</h2>
          <ImageUploader
            folder="products"
            value={values.images}
            onChange={(images) => update("images", images)}
            invalid={Boolean(errors.images)}
          />
          {errors.images && (
            <p className="mt-2 text-[13px] text-red-600">{errors.images}</p>
          )}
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
            hint={
              categories.length === 0
                ? "Create categories under Categories."
                : undefined
            }
          >
            <Select
              id="category"
              value={values.categoryId ?? ""}
              onChange={(event) =>
                update("categoryId", event.target.value || null)
              }
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Minimum order quantity"
            htmlFor="moq"
            error={errors.minQuantity}
            hint="Optional. Shown on the product."
          >
            <Input
              id="moq"
              type="number"
              min={1}
              inputMode="numeric"
              value={values.minQuantity ?? ""}
              onChange={(event) =>
                update(
                  "minQuantity",
                  event.target.value === ""
                    ? null
                    : Number.parseInt(event.target.value, 10),
                )
              }
              invalid={Boolean(errors.minQuantity)}
            />
          </Field>
        </Card>

        <Card className="flex flex-col gap-5 p-6">
          <div>
            <h2 className="text-sm font-bold">Pricing</h2>
            <p className="mt-1 text-[13px] text-muted">
              The supplier price is only visible here, never on the website.
            </p>
          </div>
          <Field
            label="Supplier price (₹)"
            htmlFor="supplierPrice"
            error={errors.supplierPrice}
            hint="Original price per unit. Private — for your reference."
          >
            <Input
              id="supplierPrice"
              type="number"
              min={1}
              step="any"
              inputMode="decimal"
              value={costValues.supplierPrice ?? ""}
              onChange={(event) =>
                updateCost(
                  "supplierPrice",
                  event.target.value === "" ? null : Number(event.target.value),
                )
              }
              invalid={Boolean(errors.supplierPrice)}
            />
          </Field>
          <Field
            label="Markup (%)"
            htmlFor="markup"
            error={errors.markupPercent}
            hint="Added on top of the supplier price."
          >
            <Input
              id="markup"
              type="number"
              min={0}
              max={500}
              step="any"
              inputMode="decimal"
              value={
                Number.isFinite(costValues.markupPercent)
                  ? costValues.markupPercent
                  : ""
              }
              onChange={(event) =>
                updateCost(
                  "markupPercent",
                  event.target.value === ""
                    ? Number.NaN
                    : Number(event.target.value),
                )
              }
              invalid={Boolean(errors.markupPercent)}
            />
          </Field>
          {hasSupplierPrice ? (
            <div className="rounded-md bg-mist p-4">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-muted">
                Website price
              </p>
              <p className="mt-1 text-xl font-extrabold">
                {derivedPrice ? formatPrice(derivedPrice) : "—"}
              </p>
              <p className="mt-1 text-[12px] text-muted">
                {formatPrice(costValues.supplierPrice as number)} +{" "}
                {Number.isFinite(costValues.markupPercent)
                  ? costValues.markupPercent
                  : 0}
                % · what visitors see
              </p>
            </div>
          ) : (
            <Field
              label="Website price (₹)"
              htmlFor="price"
              error={errors.price}
              hint="Without a supplier price, set the price visitors see directly. Leave empty for “Price on request”."
            >
              <Input
                id="price"
                type="number"
                min={1}
                step="any"
                inputMode="decimal"
                value={values.price ?? ""}
                onChange={(event) =>
                  update(
                    "price",
                    event.target.value === ""
                      ? null
                      : Number(event.target.value),
                  )
                }
                invalid={Boolean(errors.price)}
              />
            </Field>
          )}
        </Card>

        <div className="flex gap-2 lg:sticky lg:top-6">
          <Link
            href="/products"
            className={buttonStyles({
              variant: "secondary",
              className: "flex-1",
            })}
          >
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
