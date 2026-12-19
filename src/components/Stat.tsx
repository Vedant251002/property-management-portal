export function Stat({ label, value, sub, tone = "text-slate-900" }: { label: string; value: string; sub?: string; tone?: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-2 text-2xl font-semibold ${tone}`}>{value}</p>
      {sub && <p className="mt-1 text-sm text-slate-500">{sub}</p>}
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const tone: Record<string, string> = {
    Open: "bg-rose-50 text-rose-700",
    Scheduled: "bg-sky-50 text-sky-700",
    "In progress": "bg-amber-50 text-amber-700",
    Resolved: "bg-emerald-50 text-emerald-700",
    paid: "bg-emerald-50 text-emerald-700",
    overdue: "bg-rose-50 text-rose-700",
    due: "bg-slate-100 text-slate-600",
    reported: "bg-amber-50 text-amber-700",
    Urgent: "bg-rose-600 text-white",
    Normal: "bg-slate-100 text-slate-600",
    Low: "bg-slate-50 text-slate-500",
  };
  const label: Record<string, string> = { paid: "Paid", overdue: "Overdue", due: "Due", reported: "Paid, to confirm" };
  return <span className={`pill ${tone[status] ?? "bg-slate-100 text-slate-600"}`}>{label[status] ?? status}</span>;
}
