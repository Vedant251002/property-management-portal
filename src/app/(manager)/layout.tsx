import { requireManager } from "@/lib/auth";
import { Nav } from "@/components/Nav";
import { logoutAction } from "../actions";

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireManager();
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-white/10 bg-white/[0.04] px-4 py-6 md:flex">
        <div className="mb-8 flex items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl logo-glow text-lg text-white">⌂</div>
          <div>
            <p className="font-semibold leading-tight">Property Portal</p>
            <p className="text-xs text-slate-400">Manager</p>
          </div>
        </div>
        <Nav />
        <div className="mt-auto rounded-xl bg-white/[0.03] p-3 text-sm">
          <p className="font-medium">{user.name}</p>
          <form action={logoutAction}>
            <button className="text-xs text-slate-400 hover:underline">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="flex-1 overflow-x-hidden">
        <div className="mx-auto max-w-6xl px-8 py-8">{children}</div>
      </main>
    </div>
  );
}
