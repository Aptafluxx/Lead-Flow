import Link from "next/link";
import { LoginForm } from "./login-form";

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-line bg-surface p-7 shadow-card sm:p-9">
        <Link
          href="/"
          className="inline-flex items-center gap-3 text-sm font-bold tracking-tight text-teal"
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-teal text-cream">
            C.
          </span>
          Cedar <span className="-ml-2 font-normal text-muted">&amp; Co.</span>
        </Link>
        <p className="mt-8 text-xs font-semibold uppercase tracking-[0.16em] text-teal">
          LeadFlow admin
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          Sign in to your pipeline
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted">
          Enter your admin password to view and manage inquiries.
        </p>
        <LoginForm />
      </section>
    </main>
  );
}
