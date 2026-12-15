import type { Metadata } from "next";
import { Badge, Card, EmptyState, PageHeader, Table, Td, Th, Tr, AppLink as Link } from "@/components/ui/primitives";
import { formatRelative } from "@/domain/shared/dates";
import { requireUserPage } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";

export const metadata: Metadata = { title: "AI runs" };

const TASK_LABELS = {
  TRIP_REQUIREMENTS_EXTRACTION: "Requirements from conversation",
  ITINERARY_DRAFT: "Itinerary draft",
  CLIENT_CHAT: "Client chat reply",
  FEED_CURATION: "Feed: Instagram post picks",
  BOOKING_REQUEST: "Booking request email",
} as const;

/** Every model call, for debugging and cost. Holds ids and counts only — no prompts or client text. */
export default async function AiRunsPage() {
  await requireUserPage("/admin/ai-runs");
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [runs, usage] = await Promise.all([
    prisma.aiRun.findMany({ orderBy: { createdAt: "desc" }, take: 100 }),
    // ACX.4: the cost view. Tokens, not money: per-model prices live in the AI Gateway dashboard.
    prisma.aiRun.groupBy({
      by: ["task", "model", "status"],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
      _sum: { inputTokens: true, outputTokens: true },
    }),
  ]);
  const byTaskModel = new Map<string, { task: keyof typeof TASK_LABELS; model: string; runs: number; failed: number; input: number; output: number }>();
  for (const row of usage) {
    const key = `${row.task}|${row.model}`;
    const entry = byTaskModel.get(key) ?? { task: row.task, model: row.model, runs: 0, failed: 0, input: 0, output: 0 };
    entry.runs += row._count._all;
    if (row.status !== "SUCCEEDED") entry.failed += row._count._all;
    entry.input += row._sum.inputTokens ?? 0;
    entry.output += row._sum.outputTokens ?? 0;
    byTaskModel.set(key, entry);
  }
  const summary = [...byTaskModel.values()].sort((a, b) => b.input + b.output - (a.input + a.output));
  const n = new Intl.NumberFormat("en-GB");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="System"
        title="AI runs"
        description={`Provider: ${env().AI_PROVIDER === "fake" ? "fake (deterministic, offline)" : "Vercel AI Gateway"}. Latest 100 calls.`}
      />
      {summary.length > 0 && (
        <Card>
          <Table>
            <caption className="px-4 pt-3 text-left text-sm font-semibold text-ink-900">Usage in the last 30 days</caption>
            <thead>
              <tr>
                <Th>Task</Th>
                <Th>Model</Th>
                <Th className="text-right">Calls</Th>
                <Th className="text-right">Failed</Th>
                <Th className="text-right">Tokens in</Th>
                <Th className="text-right">Tokens out</Th>
              </tr>
            </thead>
            <tbody>
              {summary.map((row) => (
                <Tr key={`${row.task}|${row.model}`}>
                  <Td>{TASK_LABELS[row.task]}</Td>
                  <Td className="text-xs text-ink-500">{row.model}</Td>
                  <Td className="text-right tabular-nums">{n.format(row.runs)}</Td>
                  <Td className="text-right tabular-nums text-ink-500">{row.failed ? n.format(row.failed) : "—"}</Td>
                  <Td className="text-right tabular-nums text-ink-500">{n.format(row.input)}</Td>
                  <Td className="text-right tabular-nums text-ink-500">{n.format(row.output)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
      {runs.length === 0 ? (
        <EmptyState title="No AI calls yet" description="They appear here when staff or clients use an AI feature." />
      ) : (
        <Card>
          <Table>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Task</Th>
                <Th>Model</Th>
                <Th>Status</Th>
                <Th className="text-right">Tokens in / out</Th>
                <Th className="text-right">Latency</Th>
                <Th>Output (ids and counts)</Th>
              </tr>
            </thead>
            <tbody>
              {runs.map((run) => (
                <Tr key={run.id}>
                  <Td className="whitespace-nowrap text-ink-500">{formatRelative(run.createdAt)}</Td>
                  <Td>
                    {TASK_LABELS[run.task]}
                    {run.entityType === "Trip" && run.entityId && (
                      <Link href={`/admin/trips/${run.entityId}`} className="block text-xs text-teal-600 hover:underline">
                        Open trip
                      </Link>
                    )}
                  </Td>
                  <Td className="text-xs text-ink-500">
                    {run.model}
                    <span className="block">{run.promptVersion}</span>
                  </Td>
                  <Td>
                    <Badge tone={run.status === "SUCCEEDED" ? "success" : "danger"}>{run.status.toLowerCase()}</Badge>
                    {run.attempts > 1 && <span className="block text-xs text-ink-400">{run.attempts} attempts</span>}
                  </Td>
                  <Td className="text-right tabular-nums text-ink-500">
                    {run.inputTokens ?? "—"} / {run.outputTokens ?? "—"}
                  </Td>
                  <Td className="text-right tabular-nums text-ink-500">{run.latencyMs} ms</Td>
                  <Td className="max-w-[280px] truncate font-mono text-xs text-ink-500">
                    {run.output ? JSON.stringify(run.output) : run.errorCode ?? "—"}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
    </div>
  );
}
