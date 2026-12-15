import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";
import { prisma, resetDatabase } from "./helpers";
import { recipientHash, sendTripReadyNotice, setEmailTransport } from "@/lib/services/notifications";

describe("notification log (ACX.1, integration)", () => {
  beforeEach(resetDatabase);
  afterEach(() => setEmailTransport(null));
  afterAll(resetDatabase);

  it("records each send by template and hashed recipient, never the address or the words", async () => {
    setEmailTransport({ name: "test", send: async () => {} });
    expect(await sendTripReadyNotice({ to: " Hannah@Example.com", tripName: "Hannah's week (demo)", link: "http://x/trip" })).toBe(true);

    const [row] = await prisma.notificationLog.findMany();
    expect(row).toMatchObject({ template: "tripReadyNotice", transport: "test", status: "SENT", recipientHash: recipientHash("hannah@example.com") });
    expect(JSON.stringify(row)).not.toMatch(/hannah|week/i);
  });

  it("records a failed delivery without failing the caller", async () => {
    setEmailTransport({ name: "test", send: async () => { throw new Error("SMTP down"); } });
    expect(await sendTripReadyNotice({ to: "a@example.com", tripName: "T", link: "l" })).toBe(false);
    expect((await prisma.notificationLog.findFirstOrThrow()).status).toBe("FAILED");
  });
});
