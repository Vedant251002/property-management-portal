import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "../src/lib/db";
import { chargeState, dueDateFor, ensureCharges } from "../src/lib/rent";

afterAll(() => prisma.$disconnect());

describe("rent charges", () => {
  it("puts the due date on the lease's due day, or the last day of a short month", () => {
    expect(dueDateFor("2026-12", 5).toISOString().slice(0, 10)).toBe("2026-12-05");
    expect(dueDateFor("2027-02", 31).toISOString().slice(0, 10)).toBe("2027-02-28");
  });

  it("knows paid, overdue and upcoming", () => {
    const now = new Date("2026-12-19T10:00:00Z");
    expect(chargeState({ paidAt: new Date(), dueDate: new Date("2026-12-01") }, now)).toBe("paid");
    expect(chargeState({ paidAt: null, dueDate: new Date("2026-12-01") }, now)).toBe("overdue");
    expect(chargeState({ paidAt: null, dueDate: new Date("2027-01-01") }, now)).toBe("due");
  });

  it("creates each month's charge once, however often it runs", async () => {
    const before = await prisma.rentCharge.count();
    await ensureCharges();
    await ensureCharges();
    expect(await prisma.rentCharge.count()).toBe(before);
    const leases = await prisma.lease.count({ where: { active: true } });
    const thisMonth = await prisma.rentCharge.count({ where: { month: (await prisma.rentCharge.findFirstOrThrow({ orderBy: { month: "desc" } })).month } });
    expect(thisMonth).toBe(leases);
  });
});
