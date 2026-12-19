import { prisma } from "@/lib/db";
import { rupees, shortDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Tenants() {
  const leases = await prisma.lease.findMany({
    where: { active: true },
    include: { tenant: true, unit: { include: { property: true } }, charges: { where: { paidAt: null, dueDate: { lt: new Date() } } } },
    orderBy: { unit: { label: "asc" } },
  });
  return (
    <div>
      <h1 className="glow-text text-3xl font-semibold tracking-tight">Tenants</h1>
      <p className="mt-1 text-sm text-slate-400">{leases.length} active leases.</p>
      <div className="card mt-6 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.03] text-left text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3">Tenant</th>
              <th className="px-5 py-3">Home</th>
              <th className="px-5 py-3 text-right">Rent</th>
              <th className="px-5 py-3 text-right">Deposit</th>
              <th className="px-5 py-3">Lease ends</th>
              <th className="px-5 py-3">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {leases.map((l) => {
              const owed = l.charges.reduce((s, c) => s + c.amount, 0);
              return (
                <tr key={l.id}>
                  <td className="px-5 py-3">
                    <p className="font-medium">{l.tenant.name}</p>
                    <p className="text-xs text-slate-400">{l.tenant.email}</p>
                  </td>
                  <td className="px-5 py-3">
                    {l.unit.property.name}, {l.unit.label}
                  </td>
                  <td className="px-5 py-3 text-right">{rupees(l.rent)}</td>
                  <td className="px-5 py-3 text-right text-slate-400">{rupees(l.deposit)}</td>
                  <td className="px-5 py-3 text-slate-400">{shortDate(l.endDate)}</td>
                  <td className="px-5 py-3">
                    {owed ? <span className="font-medium text-rose-400">{rupees(owed)} overdue</span> : <span className="text-emerald-300">Paid up</span>}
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
