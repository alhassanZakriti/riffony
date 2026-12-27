import type { Metadata } from "next";
import { NeckRunPage } from "@/features/neck-run/neck-run-page";

export const metadata: Metadata = { title: "Neck Run" };

export default function Page() {
  return <NeckRunPage />;
}
