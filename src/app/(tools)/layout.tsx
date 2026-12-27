import { ToolShell } from "@/components/navigation/tool-shell";

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return <ToolShell>{children}</ToolShell>;
}
