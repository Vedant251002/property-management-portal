import Link from "next/link";
import { prisma } from "@/lib/db";
import { currentMonth, monthLabel, rupees, shortDate } from "@/lib/format";
import { chargeState, ensureCharges } from "@/lib/rent";
import { StatusPill } from "@/components/Stat";
import { markPaid } from "../../actions";

export const dynamic = "force-dynamic";

function reminderLink(phone: string, name: string, amount: number, month: string, unit: string) {
  const text = `Hello ${name.split(" ")[0]}, a gentle reminder that the rent of ${rupees(amount)} for ${unit} for ${monthLabel(month)} is pending. You can pay by UPI and share the reference in the tenant portal. Thank you!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export default async function Rent({ searchParams }: { searchParams: { month?: string } }) {
  await ensureCharges();
  const months = (await prisma.rentCharge.findMany({ select: { month: true }, distinct: ["month"], orderBy: { month: "desc" }, take: 6 })).map((m) => m.month);
  const month = searchParams.month && months.includes(searchParams.month) ? searchParams.month : currentMonth();
  const charges = await prisma.rentCharge.findMany({
    where: { OR: [{ month }, { paidAt: null, dueDate: { lt: new Date() } }] },
    include: { lease: { include: { tenant: true, unit: { include: { property: true } } } } },
    orderBy: [{ paidAt: { sort: "asc", nulls: "first" } }, { dueDate: "asc" }],
  });

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="glow-text text-3xl font-semibold tracking-tight">Rent</h1>
          <p className="mt-1 text-sm text-slate-400">{monthLabel(month)}, plus anything still unpaid from earlier months.</p>
        </div>
        <div className="flex gap-2">
          {months.map((m) => (
            <Link
              key={m}
              href={`/rent?month=${m}`}
              className={`rounded-lg px-3 py-1.5 text-sm ${m === month ? "bg-gradient-to-r from-indigo-500 to-cyan-500 text-white shadow-[0_0_20px_-4px] shadow-indigo-500/70" : "bg-white/[0.04] text-slate-300 ring-1 ring-white/10"}`}
            >
              {monthLabel(m).split(" ")[0].slice(0, 3)}
            </Link>
          ))}
        </div>
      </div>
      <div className="card mt-6 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3">Tenant</th>
              <th className="px-5 py-3">Month</th>
              <th className="px-5 py-3 text-right">Amount</th>
              <th className="px-5 py-3">Due</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {charges.map((c) => {
              const state = c.reportedAt && !c.paidAt ? "reported" : chargeState(c);
              const unit = `${c.lease.unit.property.name} ${c.lease.unit.label}`;
              return (
                <tr key={c.id} className={state === "overdue" ? "bg-rose-500/[0.06]" : ""}>
                  <td className="px-5 py-3">
                    <p className="font-medium">{c.lease.tenant.name}</p>
                    <p className="text-xs text-slate-400">{unit}</p>
                  </td>
                  <td className="px-5 py-3">{monthLabel(c.month)}</td>
                  <td className="px-5 py-3 text-right font-medium">{rupees(c.amount)}</td>
                  <td className="px-5 py-3 text-slate-400">{shortDate(c.dueDate)}</td>
                  <td className="px-5 py-3">
                    <StatusPill status={state} />
                    {c.paidAt && <p className="mt-1 text-xs text-slate-400">{c.method} · {shortDate(c.paidAt)}</p>}
                    {state === "reported" && <p className="mt-1 text-xs text-slate-400">UPI ref {c.reference}</p>}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {!c.paidAt && (
                      <div className="flex justify-end gap-2">
                        {state === "overdue" && (
                          <a
                            href={reminderLink(c.lease.tenant.phone, c.lease.tenant.name, c.amount, c.month, unit)}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-outline px-3 py-1.5 text-xs"
                          >
                            Remind on WhatsApp
                          </a>
                        )}
                        <form action={markPaid}>
                          <input type="hidden" name="chargeId" value={c.id} />
                          <input type="hidden" name="method" value="UPI" />
                          <button className="btn-primary px-3 py-1.5 text-xs">{state === "reported" ? "Confirm payment" : "Mark paid"}</button>
                        </form>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
