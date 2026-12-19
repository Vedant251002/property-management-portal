// Monthly rent charges. One charge per active lease per month, created on
// demand (idempotent), so the ledger is always complete up to this month.
import { prisma } from "./db";
import { currentMonth } from "./format";

function monthsFrom(start: Date, until: string): string[] {
  const out: string[] = [];
  const ist = new Date(start.getTime() + 330 * 60_000);
  let y = ist.getUTCFullYear();
  let m = ist.getUTCMonth() + 1;
  for (;;) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    if (key > until) break;
    out.push(key);
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
  return out;
}

/** Due date: the lease's due day in that month, 10:00 IST. */
export function dueDateFor(month: string, dueDay: number): Date {
  const [y, m] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1, Math.min(dueDay, lastDay), 4, 30));
}

export async function ensureCharges(until = currentMonth()) {
  const leases = await prisma.lease.findMany({ where: { active: true } });
  for (const lease of leases) {
    for (const month of monthsFrom(lease.startDate, until)) {
      await prisma.rentCharge.upsert({
        where: { leaseId_month: { leaseId: lease.id, month } },
        update: {},
        create: { leaseId: lease.id, month, amount: lease.rent, dueDate: dueDateFor(month, lease.dueDay) },
      });
    }
  }
}

export type ChargeState = "paid" | "overdue" | "due";

export function chargeState(c: { paidAt: Date | null; dueDate: Date }, now = new Date()): ChargeState {
  if (c.paidAt) return "paid";
  return c.dueDate < now ? "overdue" : "due";
}
