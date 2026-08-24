"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { adminApi, ApiError } from "@/components/admin/lib/adminApi";
import { PageForm } from "@/components/admin/PageForm";
import { PageHeader, Card, CardBody, Skeleton } from "@/components/ui/misc";

export default function EditPageRoute() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["admin", "page", id],
    queryFn: () => adminApi.pages.get(id),
  });

  return (
    <div>
      <PageHeader title="Edit page" description={data?.page.title} />
      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : isError ? (
        <p className="rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
          {error instanceof ApiError ? error.message : "Failed to load page"}
        </p>
      ) : data ? (
        <Card>
          <CardBody>
            <PageForm
              initial={data.page}
              onSaved={() => router.push("/admin/pages")}
              onCancel={() => router.push("/admin/pages")}
            />
          </CardBody>
        </Card>
      ) : null}
    </div>
  );
}
