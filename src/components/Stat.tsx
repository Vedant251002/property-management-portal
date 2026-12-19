export function Stat({ label, value, sub, tone = "text-slate-50" }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${tone}`}>{value}</p>
      {sub && <p className="mt-1 text-sm text-slate-400">{sub}</p>}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const tone: Record<string, string> = {
    Open: "bg-rose-500/10 text-rose-300",
    Scheduled: "bg-sky-500/10 text-sky-300",
    "In progress": "bg-amber-500/10 text-amber-300",
    Resolved: "bg-emerald-500/10 text-emerald-300",
    paid: "bg-emerald-500/10 text-emerald-300",
    overdue: "bg-rose-500/10 text-rose-300",
    due: "bg-white/[0.06] text-slate-300",
    reported: "bg-amber-500/10 text-amber-300",
    Urgent: "bg-rose-600 text-white",
    Normal: "bg-white/[0.06] text-slate-300",
    Low: "bg-white/[0.03] text-slate-400",
  };
  const label: Record<string, string> = { paid: "Paid", overdue: "Overdue", due: "Due", reported: "Paid, to confirm" };
  return <span className={`pill ${tone[status] ?? "bg-white/[0.06] text-slate-300"}`}>{label[status] ?? status}</span>;
}
