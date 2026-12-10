"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";

import { ProductForm } from "@/components/products/ProductForm";
import { buttonStyles } from "@/components/ui/Button";
import { EmptyState, PageHeader } from "@/components/ui/Display";
import { PageLoader } from "@/components/ui/Spinner";
import { getProductCost } from "@/lib/services/productCosts";
import { getProduct } from "@/lib/services/products";
import { websiteUrl } from "@/lib/utils";
import type { Product, ProductCost } from "@/types";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null | undefined>(undefined);
  const [cost, setCost] = useState<ProductCost | null>(null);

  useEffect(() => {
    let isCurrent = true;
    // The cost record is optional: older products (or unpublished rules) simply have none.
    Promise.all([getProduct(id), getProductCost(id).catch(() => null)])
      .then(([result, costResult]) => {
        if (!isCurrent) return;
        setCost(costResult);
        setProduct(result);
      })
      .catch(() => isCurrent && setProduct(null));
    return () => {
      isCurrent = false;
    };
  }, [id]);

  if (product === undefined) return <PageLoader />;
  if (product === null) {
    return (
      <EmptyState
        icon={<ExternalLink className="h-5 w-5" />}
        title="Product not found"
        description="It may have been deleted."
        action={
          <Link href="/products" className={buttonStyles()}>
            Back to products
          </Link>
        }
      />
    );
  }

  return (
    <>
      <PageHeader
        title="Edit product"
        description={product.title}
        actions={
          product.visible && (
            <a
              href={`${websiteUrl}/products/${product.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonStyles({ variant: "secondary" })}
            >
              <ExternalLink className="h-4 w-4" /> View on site
            </a>
          )
        }
      />
      <ProductForm product={product} cost={cost} />
    </>
  );
}
