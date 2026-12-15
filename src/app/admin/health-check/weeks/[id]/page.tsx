import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppLink as Link, Card, PageHeader } from "@/components/ui/primitives";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { WeekForm, type WeekFormValues } from "../week-form";

export const metadata: Metadata = { title: "Sample week" };

export default async function WeekPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireUserPage(`/admin/health-check/weeks/${id}`);
  const row = await prisma.weekTemplate.findUnique({ where: { id } });
  if (!row) notFound();
  const week: WeekFormValues = { ...row, days: row.days as WeekFormValues["days"] };
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={<Link href="/admin/health-check#weeks" className="hover:underline">Health check package</Link>}
        title={row.name}
        description={`${row.totalDays} days, health days ${row.healthStartDay} to ${row.healthStartDay + 2}.`}
      />
      <Card>
        <WeekForm week={week} />
      </Card>
    </div>
  );
}
