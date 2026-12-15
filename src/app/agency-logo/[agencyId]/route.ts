import { prisma } from "@/lib/db";
import { getCurrentAgencyUser, getCurrentClient, getCurrentUser } from "@/lib/auth/guards";
import { getObject } from "@/lib/storage";
import { proposalAgencyId } from "@/lib/services/agency-trips";

/**
 * An agency's logo, from the private store. Shown to Aal Care staff, the
 * agency's own users, its travellers and anyone holding an open proposal link
 * of that agency (`?proposal=<token>`); anyone else gets a 404, so the route
 * does not reveal which agencies work with us.
 */
export async function GET(request: Request, { params }: { params: Promise<{ agencyId: string }> }) {
  const { agencyId } = await params;
  const token = new URL(request.url).searchParams.get("proposal");
  const allowed = (token !== null && (await proposalAgencyId(token)) === agencyId) || (await mayView(agencyId));
  const agency = allowed ? await prisma.agency.findUnique({ where: { id: agencyId }, select: { logoKey: true } }) : null;
  const file = agency?.logoKey ? await getObject(agency.logoKey) : null;
  if (!file) return new Response("Not found", { status: 404 });
  const body = Buffer.isBuffer(file.body) ? new Uint8Array(file.body) : file.body;
  return new Response(body, {
    headers: {
      "Content-Type": file.contentType,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function mayView(agencyId: string): Promise<boolean> {
  if (await getCurrentUser()) return true;
  const agencyUser = await getCurrentAgencyUser();
  if (agencyUser?.agency.id === agencyId) return true;
  const client = await getCurrentClient();
  if (!client) return false;
  const row = await prisma.client.findUnique({ where: { id: client.id }, select: { agencyId: true } });
  return row?.agencyId === agencyId;
}
