import type { Metadata } from "next";
import { Welcome } from "@/features/billing/welcome";

export const metadata: Metadata = {
  title: "Welcome",
  description: "Your RIFFONY plan after paying.",
  robots: { index: false },
};

export default function WelcomePage() {
  return <Welcome />;
}
