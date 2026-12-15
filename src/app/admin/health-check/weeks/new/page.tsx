import type { Metadata } from "next";
import { AppLink as Link, Card, PageHeader } from "@/components/ui/primitives";
import { requireUserPage } from "@/lib/auth/guards";
import { WeekForm } from "../week-form";

export const metadata: Metadata = { title: "New sample week" };

export default async function NewWeekPage() {
  await requireUserPage("/admin/health-check/weeks/new");
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<Link href="/admin/health-check#weeks" className="hover:underline">Health check package</Link>}
        title="New sample week"
        description="A ready-made week around the health days, for the site and as a starting point for agencies."
      />
      <Card>
        <WeekForm week={null} />
      </Card>
    </div>
  );
}
