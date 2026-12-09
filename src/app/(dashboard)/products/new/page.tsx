import type { Metadata } from "next";

import { ProductForm } from "@/components/products/ProductForm";
import { PageHeader } from "@/components/ui/Display";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage() {
  return (
    <>
      <PageHeader title="New product" description="Add a product to the catalogue." />
      <ProductForm />
    </>
  );
}
