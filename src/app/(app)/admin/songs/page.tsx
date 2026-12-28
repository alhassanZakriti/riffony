import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/controls";
import { LibraryAdmin } from "@/features/admin/songs/library-admin";
import { isAdmin } from "@/lib/auth/admin";

export const metadata: Metadata = {
  title: "Song library",
  robots: { index: false, follow: false },
};

export default function AdminSongsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl space-y-6">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-80 w-full" />
        </div>
      }
    >
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  // Looks like any missing page to everyone else.
  if (!(await isAdmin())) notFound();
  return <LibraryAdmin />;
}
