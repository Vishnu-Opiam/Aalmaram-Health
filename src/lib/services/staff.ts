import "server-only";
import { prisma } from "@/lib/db";

/** Active staff, for relationship-manager pickers. */
export function loadStaffOptions() {
  return prisma.user.findMany({
    where: { status: "ACTIVE" },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

/**
 * Agencies a client can belong to: any that has not ended, plus the client's
 * current one even if it has, so saving the form never moves them silently.
 */
export function loadAgencyOptions(keepId: string | null = null) {
  return prisma.agency.findMany({
    where: { OR: [{ status: { not: "ENDED" } }, ...(keepId ? [{ id: keepId }] : [])] },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}
