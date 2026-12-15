import { getCurrentUser } from "@/lib/auth/guards";
import { exportClientData } from "@/lib/services/privacy";

/** ACX.3: everything we hold about one client, as JSON, for signed-in staff only (404 for anyone else). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Not found", { status: 404 });
  const { id } = await params;
  const data = await exportClientData(id, user).catch(() => null);
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="client-${id}.json"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
