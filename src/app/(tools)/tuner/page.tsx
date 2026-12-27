import type { Metadata } from "next";
import { TunerPage } from "@/features/tuner/tuner-page";

export const metadata: Metadata = {
  title: "Guitar tuner",
  description: "Tune your guitar with your microphone. Free, no account, seven tunings.",
};

export default function Page() {
  return <TunerPage />;
}
