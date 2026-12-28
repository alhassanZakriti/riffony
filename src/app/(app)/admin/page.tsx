import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/training/page-header";
import { ButtonLink } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/controls";
import { AdminDashboard } from "@/features/admin/admin-dashboard";
import { readRange } from "@/features/admin/range";
import { RangePicker } from "@/features/admin/range-picker";
import { isAdmin } from "@/lib/auth/admin";
import { loadAdminStats } from "@/lib/db/admin-stats";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

type Params = Promise<{ period?: string | string[] }>;

export default function AdminPage({ searchParams }: { searchParams: Params }) {
  return (
    <div className="mx-auto max-w-5xl">
      <Suspense fallback={<Loading />}>
        <Dashboard searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ searchParams }: { searchParams: Params }) {
  // Looks like any missing page to everyone else.
  if (!(await isAdmin())) notFound();

  const range = readRange((await searchParams).period);
  const stats = await loadAdminStats(range);

  return (
    <>
      <PageHeader title="Admin" description="Who is joining, and how they use RIFFONY." action={
          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/admin/songs">Song library</ButtonLink>
            <RangePicker value={range.value} />
          </div>
        }
      />
      <AdminDashboard stats={stats} range={range} />
    </>
  );
}

function Loading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="h-52 w-full" />
      <Skeleton className="h-72 w-full" />
    </div>
  );
}
