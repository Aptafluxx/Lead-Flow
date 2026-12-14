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
          className="text-sm font-semibold text-ink"
        >
          Admin password
        </label>
        <input
          autoComplete="current-password"
          className="mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-teal focus:ring-2 focus:ring-teal/15"
          id="password"
          name="password"
          required
          type="password"
          aria-describedby={state.error ? "login-error" : undefined}
        />
      </div>

      <div aria-live="polite" className="min-h-5 text-sm">
        {state.error && (
          <p id="login-error" className="font-medium text-error">
            {state.error}
          </p>
        )}
      </div>

      <button
        className="w-full rounded-xl bg-teal px-5 py-3.5 text-sm font-semibold text-cream transition hover:bg-teal-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
