"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="mt-7 space-y-5">
      <div>
        <label
          htmlFor="password"
          className="text-base font-semibold text-ink"
        >
          Password
        </label>
        <input
          autoComplete="current-password"
          className="mt-2 min-h-12 w-full rounded-lg border border-line bg-surface px-4 text-base text-ink placeholder:text-muted"
          id="password"
          name="password"
          required
          type="password"
          aria-describedby={state.error ? "login-error" : undefined}
        />
      </div>

      <div aria-live="polite" className="min-h-5 text-sm">
        {state.error && (
          <p id="login-error" className="flex items-start gap-2 font-medium text-danger">
            <svg aria-hidden="true" className="mt-1 size-5 shrink-0" viewBox="0 0 20 20" fill="none">
              <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
              <path d="M10 6v4.5M10 13.5h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span>{state.error}</span>
          </p>
        )}
      </div>

      <button
        className="min-h-11 w-full rounded-lg bg-brand px-5 text-base font-semibold text-brand-ink hover:bg-ink disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
