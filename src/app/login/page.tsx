import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-500/10 via-transparent to-sky-500/10 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl logo-glow text-xl text-white">⌂</div>
          <h1 className="mt-3 text-xl font-semibold">Property Portal</h1>
          <p className="text-sm text-slate-400">Rent, tenants and repairs in one place</p>
        </div>
        <LoginForm />
        <div className="mt-4 rounded-xl bg-slate-900/80 p-4 text-xs text-slate-300 ring-1 ring-white/10">
          <p className="font-medium text-slate-200">Demo accounts (password demo1234)</p>
          <p className="mt-1">Manager: manager@demo.in</p>
          <p>Tenant: tenant@demo.in</p>
        </div>
      </div>
    </div>
  );
}
