import { LoginForm } from "./LoginForm";

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-sky-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-xl text-white">⌂</div>
          <h1 className="mt-3 text-xl font-semibold">Property Portal</h1>
          <p className="text-sm text-slate-500">Rent, tenants and repairs in one place</p>
        </div>
        <LoginForm />
        <div className="mt-4 rounded-xl bg-white/70 p-4 text-xs text-slate-600 ring-1 ring-slate-200">
          <p className="font-medium text-slate-700">Demo accounts (password demo1234)</p>
          <p className="mt-1">Manager: manager@demo.in</p>
          <p>Tenant: tenant@demo.in</p>
        </div>
      </div>
    </div>
  );
}
