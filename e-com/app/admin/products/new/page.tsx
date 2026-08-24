"use client";

import { ProductForm } from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/ui/misc";

export default function NewProductPage() {
  return (
    <div>
      <PageHeader title="New product" description="Add a product to the catalog" />
      <ProductForm mode="create" />
    </div>
  );
}
