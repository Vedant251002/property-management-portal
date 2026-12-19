import { prisma } from "@/lib/db";
import { shortDate } from "@/lib/format";
import { StatusPill } from "@/components/Stat";
import { updateRequest } from "../../actions";

export const dynamic = "force-dynamic";

const COLUMNS = ["Open", "Scheduled", "In progress", "Resolved"] as const;

export default async function Maintenance() {
  const requests = await prisma.maintenanceRequest.findMany({
    include: { unit: { include: { property: true } }, tenant: true, updates: { orderBy: { createdAt: "desc" }, take: 1 } },
    orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
  });
  return (
    <div>
      <h1 className="glow-text text-3xl font-semibold tracking-tight">Repairs</h1>
      <p className="mt-1 text-sm text-slate-400">Requests tenants raised from their portal. Assign someone, update the status and add a note; the tenant sees it straight away.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-4">
        {COLUMNS.map((col) => {
          const items = requests.filter((r) => r.status === col);
          return (
            <div key={col} className="rounded-2xl border border-white/10 bg-white/[0.03] p-3">
              <p className="px-1 pb-2 text-sm font-semibold text-slate-300">
                {col} <span className="font-normal text-slate-500">{items.length}</span>
              </p>
              <div className="space-y-3">
                {items.map((r) => (
                  <details key={r.id} className="card group p-4 text-sm">
                    <summary className="cursor-pointer list-none">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium">{r.title}</p>
                        {r.priority === "Urgent" && <StatusPill status="Urgent" />}
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {r.unit.property.name} {r.unit.label} · {r.tenant.name}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {r.category} · raised {shortDate(r.createdAt)}
                      </p>
                      {r.assignedTo && <p className="mt-2 text-xs font-medium text-slate-200">👷 {r.assignedTo}</p>}
                      {r.updates[0] && <p className="mt-2 rounded-lg bg-white/[0.03] p-2 text-xs text-slate-300">“{r.updates[0].note}”</p>}
                    </summary>
                    <form action={updateRequest} className="mt-3 space-y-2 border-t border-white/5 pt-3">
                      <p className="text-xs text-slate-400">{r.details}</p>
                      <input type="hidden" name="id" value={r.id} />
                      <select name="status" defaultValue={r.status} className="input">
                        {COLUMNS.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                      <input name="assignedTo" defaultValue={r.assignedTo ?? ""} placeholder="Assigned to (e.g. plumber's name)" className="input" />
                      <input name="note" placeholder="Note for the tenant (optional)" className="input" />
                      <button className="btn-primary w-full">Save</button>
                    </form>
                  </details>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
