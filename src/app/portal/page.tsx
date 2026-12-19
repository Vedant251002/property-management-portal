import { prisma } from "@/lib/db";
import { requireTenant } from "@/lib/auth";
import { monthLabel, rupees, shortDate } from "@/lib/format";
import { chargeState, ensureCharges } from "@/lib/rent";
import { StatusPill } from "@/components/Stat";
import { createRequest, logoutAction, reportPayment } from "../actions";

export const dynamic = "force-dynamic";

export default async function Portal() {
  const user = await requireTenant();
  await ensureCharges();
  const lease = await prisma.lease.findFirstOrThrow({
    where: { tenantId: user.tenantId, active: true },
    include: { unit: { include: { property: true } }, charges: { orderBy: { month: "desc" }, take: 6 } },
  });
  const requests = await prisma.maintenanceRequest.findMany({
    where: { tenantId: user.tenantId },
    include: { updates: { orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
  const unpaid = lease.charges.filter((c) => !c.paidAt);
  const upiId = process.env.LANDLORD_UPI_ID ?? "landlord@upi";

  return (
    <div className="min-h-screen bg-white/[0.03]">
      <header className="border-b border-white/10 bg-white/[0.04]">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl logo-glow text-lg">⌂</div>
            <div>
              <p className="font-semibold leading-tight">My home</p>
              <p className="text-xs text-slate-400">
                {lease.unit.property.name}, {lease.unit.label}
              </p>
            </div>
          </div>
          <form action={logoutAction}>
            <button className="text-sm text-slate-400 hover:underline">Sign out</button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        <h1 className="glow-text text-3xl font-semibold tracking-tight">Hello, {user.name.split(" ")[0]}</h1>

        <section className="card p-5">
          <h2 className="font-semibold">Rent</h2>
          {unpaid.length === 0 ? (
            <p className="mt-2 text-sm text-emerald-300">You&apos;re all paid up. Thank you!</p>
          ) : (
            unpaid.map((c) => (
              <div key={c.id} className="mt-3 rounded-xl bg-white/[0.03] p-4 text-sm">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">
                      {monthLabel(c.month)}: {rupees(c.amount)}
                    </p>
                    <p className="text-slate-400">Due {shortDate(c.dueDate)}</p>
                  </div>
                  <StatusPill status={c.reportedAt ? "reported" : chargeState(c)} />
                </div>
                {!c.reportedAt && (
                  <form action={reportPayment} className="mt-3 flex flex-wrap items-center gap-2">
                    <a
                      href={`upi://pay?pa=${encodeURIComponent(upiId)}&am=${c.amount}&cu=INR&tn=${encodeURIComponent(`Rent ${lease.unit.label} ${c.month}`)}`}
                      className="btn-outline"
                    >
                      Pay by UPI
                    </a>
                    <input type="hidden" name="chargeId" value={c.id} />
                    <input name="reference" required minLength={4} placeholder="UPI reference after paying" className="input max-w-xs" />
                    <button className="btn-primary">I&apos;ve paid</button>
                  </form>
                )}
              </div>
            ))
          )}
          <p className="mt-4 text-xs text-slate-400">
            Monthly rent {rupees(lease.rent)}, due on day {lease.dueDay} of each month. Lease until {shortDate(lease.endDate)}.
          </p>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">Report a problem</h2>
          <form action={createRequest} className="mt-3 grid gap-3 sm:grid-cols-2">
            <input name="title" required minLength={3} placeholder="What's wrong? e.g. Geyser not heating" className="input sm:col-span-2" />
            <textarea name="details" required minLength={3} rows={3} placeholder="Tell us a bit more" className="input sm:col-span-2" />
            <select name="category" className="input" defaultValue="Plumbing">
              {["Plumbing", "Electrical", "Appliance", "Carpentry", "Other"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select name="priority" className="input" defaultValue="Normal">
              <option value="Low">Can wait</option>
              <option value="Normal">Normal</option>
              <option value="Urgent">Urgent (no water, no power, safety)</option>
            </select>
            <button className="btn-primary sm:col-span-2">Send request</button>
          </form>
        </section>

        <section className="card p-5">
          <h2 className="font-semibold">My requests</h2>
          <ul className="mt-3 space-y-3">
            {requests.map((r) => (
              <li key={r.id} className="rounded-xl bg-white/[0.03] p-4 text-sm">
                <div className="flex items-center justify-between">
                  <p className="font-medium">{r.title}</p>
                  <StatusPill status={r.status} />
                </div>
                <p className="text-xs text-slate-400">
                  Raised {shortDate(r.createdAt)}
                  {r.assignedTo ? ` · ${r.assignedTo}` : ""}
                </p>
                {r.updates.map((u) => (
                  <p key={u.id} className="mt-2 border-l-2 border-indigo-500/30 pl-3 text-slate-300">
                    {u.note} <span className="text-xs text-slate-500">({shortDate(u.createdAt)})</span>
                  </p>
                ))}
              </li>
            ))}
            {requests.length === 0 && <li className="text-sm text-slate-400">No requests yet.</li>}
          </ul>
        </section>
      </main>
    </div>
  );
}
