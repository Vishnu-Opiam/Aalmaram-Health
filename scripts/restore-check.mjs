#!/usr/bin/env node
/**
 * ACX.5: checks a restored database without changing it (runs in a READ ONLY transaction).
 * Prints the last applied migration, the row count of every table and the newest audit and
 * payment rows, so the person running a restore drill can see the copy is whole and how old it is.
 *
 *   DATABASE_URL="<restored branch>" node scripts/restore-check.mjs
 *
 * See docs/platform/restore-runbook.md. Never point this at anything you were not asked to check.
 */
import { PrismaClient } from "@prisma/client";

if (!process.env.DATABASE_URL) {
  console.error("Set DATABASE_URL to the database to check.");
  process.exit(1);
}
const host = new URL(process.env.DATABASE_URL).host;
const prisma = new PrismaClient();

try {
  const report = await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
    const [migration] = await tx.$queryRawUnsafe(
      `SELECT migration_name, finished_at FROM "_prisma_migrations" WHERE finished_at IS NOT NULL ORDER BY finished_at DESC LIMIT 1`,
    );
    const tables = await tx.$queryRawUnsafe(
      `SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> '_prisma_migrations' ORDER BY table_name`,
    );
    const counts = [];
    for (const { table_name } of tables) {
      const [{ n }] = await tx.$queryRawUnsafe(`SELECT count(*)::int AS n FROM "${table_name.replaceAll('"', '""')}"`);
      counts.push([table_name, n]);
    }
    const [{ audit }] = await tx.$queryRawUnsafe(`SELECT max("createdAt") AS audit FROM "ActivityLog"`);
    const [{ payment }] = await tx.$queryRawUnsafe(`SELECT max("createdAt") AS payment FROM "Payment"`);
    return { migration, counts, audit, payment };
  }, { timeout: 60_000 });

  console.log(`Database: ${host}`);
  console.log(`Last migration: ${report.migration?.migration_name ?? "none"} (${report.migration?.finished_at?.toISOString() ?? "-"})`);
  console.log(`Newest audit row: ${report.audit?.toISOString() ?? "none"}`);
  console.log(`Newest payment: ${report.payment?.toISOString() ?? "none"}`);
  console.log("");
  const width = Math.max(...report.counts.map(([t]) => t.length));
  for (const [table, n] of report.counts) console.log(`${table.padEnd(width)}  ${String(n).padStart(7)}`);
  const empty = report.counts.filter(([, n]) => n === 0).map(([t]) => t);
  console.log(`\n${report.counts.length} tables, ${empty.length} empty${empty.length ? `: ${empty.join(", ")}` : ""}.`);
} finally {
  await prisma.$disconnect();
}
