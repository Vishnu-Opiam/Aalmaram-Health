/**
 * ACX.8: AI suggestions on a direct trip wait for a staff check before the traveller can confirm.
 * Counts the AI-added items newer than the last approval; a fresh AI draft recreates its items,
 * so it always needs a new approval. Agency trips are approved by the agency instead.
 */
export function aiItemsAwaitingReview(items: { addedBy: string; createdAt: Date }[], reviewedAt: Date | null): number {
  return items.filter((i) => i.addedBy === "AI" && (reviewedAt === null || i.createdAt > reviewedAt)).length;
}
