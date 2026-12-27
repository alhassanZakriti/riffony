import { Suspense } from "react";
import { Caps } from "@/components/training/caps";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { SettingsPage } from "@/features/settings/settings-page";
import { isAdmin } from "@/lib/auth/admin";

export default function Page() {
  return (
    <SettingsPage
      footer={
        <Suspense fallback={null}>
          <AdminCard />
        </Suspense>
      }
    />
  );
}

async function AdminCard() {
  if (!(await isAdmin())) return null;
  return (
    <Card>
      <CardHeader
        title={<Caps>Admin</Caps>}
        description="New users, where they come from, and what they practise."
        action={<ButtonLink href="/admin">Open dashboard</ButtonLink>}
      />
      <CardBody className="pt-0" />
    </Card>
  );
}
