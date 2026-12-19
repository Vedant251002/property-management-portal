import Link from "next/link";
import { prisma } from "@/lib/db";
import { currentMonth, monthLabel, rupees, shortDate } from "@/lib/format";
import { chargeState, ensureCharges } from "@/lib/rent";
import { Stat, StatusPill } from "@/components/Stat";

export const dynamic = "force-dynamic";

export default async function Overview() {
  await ensureCharges();
  const month = currentMonth();
  const [units, activeLeases, monthCharges, overdue, openRequests, expiring] = await Promise.all([
    prisma.unit.count(),
    prisma.lease.count({ where: { active: true } }),
    prisma.rentCharge.findMany({ where: { month } }),
    prisma.rentCharge.findMany({
      where: { paidAt: null, dueDate: { lt: new Date() } },
      include: { lease: { include: { tenant: true, unit: { include: { property: true } } } } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.maintenanceRequest.findMany({
      where: { status: { not: "Resolved" } },
      include: { unit: true, tenant: true },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
    }),
    prisma.lease.findMany({
      where: { active: true, endDate: { lt: new Date(Date.now() + 90 * 86_400_000) } },
      include: { tenant: true, unit: true },
    }),
  ]);
  const expected = monthCharges.reduce((s, c) => s + c.amount, 0);
  const collected = monthCharges.filter((c) => c.paidAt).reduce((s, c) => s + c.amount, 0);
  const overdueTotal = overdue.reduce((s, c) => s + c.amount, 0);
  const pct = expected ? Math.round((collected / expected) * 100) : 0;

  return (
    <div>
      <h1 className="glow-text text-3xl font-semibold tracking-tight">Overview</h1>
      <p className="mt-1 text-sm text-slate-400">{monthLabel(month)} at a glance.</p>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Occupancy" value={`${Math.round((activeLeases / units) * 100)}%`} sub={`${activeLeases} of ${units} units let`} />
        <Stat label="Rent collected" value={rupees(collected)} sub={`${pct}% of ${rupees(expected)} this month`} tone="text-emerald-300" />
        <Stat label="Overdue" value={rupees(overdueTotal)} sub={`${overdue.length} unpaid ${overdue.length === 1 ? "charge" : "charges"}`} tone={overdue.length ? "text-rose-400" : "text-slate-50"} />
        <Stat label="Open repairs" value={String(openRequests.length)} sub={`${openRequests.filter((r) => r.priority === "Urgent").length} urgent`} />
      </div>

      <div className="card mt-6 p-5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">This month&apos;s rent</span>
          <span className="text-slate-400">
            {rupees(collected)} of {rupees(expected)}
          </span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-white/[0.06]">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400 shadow-[0_0_14px_-2px] shadow-emerald-400/70" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Overdue rent</h2>
            <Link href="/rent" className="text-sm text-indigo-300 hover:underline">
              Rent ledger
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-white/5">
            {overdue.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium">{c.lease.tenant.name}</p>
                  <p className="text-slate-400">
                    {c.lease.unit.property.name} {c.lease.unit.label} · {monthLabel(c.month)}, due {shortDate(c.dueDate)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium">{rupees(c.amount)}</p>
                  <StatusPill status={chargeState(c)} />
                </div>
              </li>
            ))}
            {overdue.length === 0 && <li className="py-3 text-sm text-slate-400">Everyone is up to date.</li>}
          </ul>
        </section>

        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Repairs in progress</h2>
            <Link href="/maintenance" className="text-sm text-indigo-300 hover:underline">
              All repairs
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-white/5">
            {openRequests.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-medium">{r.title}</p>
                  <p className="text-slate-400">
                    {r.unit.label} · {r.tenant.name} · {r.assignedTo ?? "Not assigned yet"}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {r.priority === "Urgent" && <StatusPill status="Urgent" />}
                  <StatusPill status={r.status} />
                </div>
              </li>
            ))}
          </ul>
          {expiring.length > 0 && (
            <p className="mt-4 rounded-lg bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
              {expiring.length} {expiring.length === 1 ? "lease ends" : "leases end"} in the next 90 days:{" "}
              {expiring.map((l) => `${l.tenant.name} (${l.unit.label})`).join(", ")}.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
