"use client";

import { useFormState, useFormStatus } from "react-dom";
import { loginAction } from "../actions";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className="btn-primary w-full" disabled={pending}>
      {pending ? "Signing in…" : "Sign in"}
    </button>
  );
}

export function LoginForm() {
  const [error, action] = useFormState(loginAction, null);
  return (
    <form action={action} className="card space-y-4 p-6">
      <label className="block text-sm">
        <span className="text-slate-300">Email</span>
        <input name="email" type="email" required className="input mt-1" />
      </label>
      <label className="block text-sm">
        <span className="text-slate-300">Password</span>
        <input name="password" type="password" required className="input mt-1" />
      </label>
      {error && <p className="text-sm text-red-400">{error}</p>}
      <Submit />
    </form>
  );
}
