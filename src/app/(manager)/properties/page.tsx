import { prisma } from "@/lib/db";
import { rupees } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Properties() {
  const properties = await prisma.property.findMany({
    include: { units: { include: { leases: { where: { active: true }, include: { tenant: true } } }, orderBy: { label: "asc" } } },
  });
  return (
    <div>
      <h1 className="text-2xl font-semibold">Properties</h1>
      <p className="mt-1 text-sm text-slate-500">Every unit, who lives there and what it rents for.</p>
      {properties.map((p) => {
        const let_ = p.units.filter((u) => u.leases.length).length;
        return (
          <section key={p.id} className="mt-6">
            <div className="flex items-end justify-between">
              <div>
                <h2 className="text-lg font-semibold">{p.name}</h2>
                <p className="text-sm text-slate-500">{p.address}</p>
              </div>
              <p className="text-sm text-slate-500">
                {let_} of {p.units.length} let ·{" "}
                {rupees(p.units.reduce((s, u) => s + (u.leases[0]?.rent ?? 0), 0))} a month
              </p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {p.units.map((u) => {
                const lease = u.leases[0];
                return (
                  <div key={u.id} className={`card p-4 ${lease ? "" : "border-dashed bg-slate-50"}`}>
                    <div className="flex items-center justify-between">
                      <p className="font-semibold">{u.label}</p>
                      <span className={`pill ${lease ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                        {lease ? "Let" : "Vacant"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {u.bedrooms} BHK · {u.areaSqft.toLocaleString("en-IN")} sq ft
                    </p>
                    <p className="mt-3 text-sm">{lease ? lease.tenant.name : "Ready for a new tenant"}</p>
                    <p className="text-sm font-medium">{rupees(lease?.rent ?? u.rent)} / month</p>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
