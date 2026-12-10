"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  EyeOff,
  Package,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { Button, buttonStyles } from "@/components/ui/Button";
import {
  Badge,
  Card,
  EmptyState,
  ErrorNotice,
  PageHeader,
} from "@/components/ui/Display";
import { Input } from "@/components/ui/Form";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageLoader } from "@/components/ui/Spinner";
import { useSubscription } from "@/lib/hooks";
import { thumbnailUrl } from "@/lib/media";
import { subscribeProductCosts } from "@/lib/services/productCosts";
import {
  deleteProduct,
  setProductFlags,
  subscribeProducts,
} from "@/lib/services/products";
import { cn, formatDate, formatPrice, getErrorMessage } from "@/lib/utils";
import type { Product, ProductCost } from "@/types";

type StatusFilter = "all" | "visible" | "hidden" | "featured";

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "visible", label: "Visible" },
  { value: "hidden", label: "Hidden" },
  { value: "featured", label: "Featured" },
];

export default function ProductsPage() {
  const {
    data: products,
    isLoading,
    error,
  } = useSubscription<Product[]>(subscribeProducts, []);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  // Private supplier prices. Errors are ignored so the list still works if the rules are not published yet.
  const [costs, setCosts] = useState<Record<string, ProductCost>>({});
  useEffect(() => subscribeProductCosts(setCosts, () => setCosts({})), []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return products.filter((product) => {
      if (filter === "visible" && !product.visible) return false;
      if (filter === "hidden" && product.visible) return false;
      if (filter === "featured" && !product.featured) return false;
      return (
        !term ||
        product.title.toLowerCase().includes(term) ||
        (product.categoryName ?? "").toLowerCase().includes(term)
      );
    });
  }, [products, search, filter]);

  const toggleFlag = async (product: Product, flag: "visible" | "featured") => {
    try {
      await setProductFlags(product.id, { [flag]: !product[flag] });
      const label =
        flag === "visible"
          ? product.visible
            ? "hidden"
            : "visible"
          : product.featured
            ? "unfeatured"
            : "featured";
      toast.success(`“${product.title}” is now ${label}.`);
    } catch (toggleError) {
      toast.error(getErrorMessage(toggleError));
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      await deleteProduct(pendingDelete);
      toast.success("Product deleted.");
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
        title="Products"
        description="Add, edit, hide or remove catalogue items."
        actions={
          <Link href="/products/new" className={buttonStyles()}>
            <Plus className="h-4 w-4" /> Add product
          </Link>
        }
      />

      {error && <ErrorNotice error={error} />}

      {isLoading ? (
        <PageLoader />
      ) : products.length === 0 ? (
        <EmptyState
          icon={<Package className="h-5 w-5" />}
          title="No products yet"
          description="Add your first product to start building the catalogue."
          action={
            <Link href="/products/new" className={buttonStyles()}>
              <Plus className="h-4 w-4" /> Add product
            </Link>
          }
        />
      ) : (
        <Card>
          <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1">
              {FILTERS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFilter(option.value)}
                  className={cn(
                    "h-8 rounded-md px-3 text-[13px] font-semibold transition-colors",
                    filter === option.value
                      ? "bg-ink text-white"
                      : "text-ink-soft hover:bg-mist",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                type="search"
                placeholder="Search products"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="pl-9"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="border-b border-line text-[12px] font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th
                    className="px-4 py-3 text-right"
                    title="Private — never shown on the website"
                  >
                    Supplier price
                  </th>
                  <th
                    className="px-4 py-3 text-right"
                    title="What visitors see"
                  >
                    Our price
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Updated</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((product) => (
                  <tr
                    key={product.id}
                    className={cn(
                      "transition-colors hover:bg-mist/50",
                      !product.visible && "text-muted",
                    )}
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/products/${product.id}`}
                        className="flex items-center gap-3"
                      >
                        <span className="h-12 w-12 shrink-0 overflow-hidden rounded-md border border-line bg-mist">
                          {product.images[0] && (
                            <img
                              src={thumbnailUrl(product.images[0].url, 96)}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          )}
                        </span>
                        <span className="font-semibold text-ink hover:underline">
                          {product.title}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3">{product.categoryName ?? "—"}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap text-muted">
                      {costs[product.id]?.supplierPrice
                        ? formatPrice(costs[product.id].supplierPrice as number)
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {product.price ? (
                        <>
                          <span className="font-semibold text-ink">
                            {formatPrice(product.price)}
                          </span>
                          {costs[product.id]?.supplierPrice && (
                            <span className="block text-[11px] text-muted">
                              +{costs[product.id].markupPercent}%
                            </span>
                          )}
                        </>
                      ) : (
                        "On request"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {product.visible ? (
                          <Badge tone="success">Visible</Badge>
                        ) : (
                          <Badge>Hidden</Badge>
                        )}
                        {product.featured && (
                          <Badge tone="accent">Featured</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {formatDate(product.updatedAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <IconAction
                          label={
                            product.visible
                              ? "Hide from website"
                              : "Show on website"
                          }
                          onClick={() => void toggleFlag(product, "visible")}
                        >
                          {product.visible ? (
                            <Eye className="h-4 w-4" />
                          ) : (
                            <EyeOff className="h-4 w-4" />
                          )}
                        </IconAction>
                        <IconAction
                          label={
                            product.featured
                              ? "Remove from featured"
                              : "Mark as featured"
                          }
                          onClick={() => void toggleFlag(product, "featured")}
                        >
                          <Star
                            className={cn(
                              "h-4 w-4",
                              product.featured && "fill-brass text-brass",
                            )}
                          />
                        </IconAction>
                        <Link
                          href={`/products/${product.id}`}
                          aria-label="Edit"
                          title="Edit"
                          className={buttonStyles({
                            variant: "ghost",
                            size: "sm",
                            className: "w-8 px-0",
                          })}
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        <IconAction
                          label="Delete"
                          onClick={() => setPendingDelete(product)}
                          danger
                        >
                          <Trash2 className="h-4 w-4" />
                        </IconAction>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <p className="p-8 text-center text-sm text-muted">
                No products match this view.
              </p>
            )}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete product?"
        message={
          <>
            <strong>{pendingDelete?.title}</strong> and its images will be
            permanently deleted. To keep it but remove it from the website, hide
            it instead.
          </>
        }
        isLoading={isDeleting}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}

function IconAction({
  label,
  onClick,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn("w-8 px-0", danger && "hover:bg-red-50 hover:text-red-600")}
    >
      {children}
    </Button>
  );
}
