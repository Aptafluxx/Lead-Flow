import Link from "next/link";
import { logout } from "@/app/admin/actions";

export function AdminBrand({ href = "/admin" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="brand-lockup"
      aria-label="Cedar & Co. home"
    >
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 28 28" fill="none">
          <path
            d="M8 21c1.2-5.7 4.2-10.2 11-14M10 16c-2.7-.7-4.1-2.3-4.3-4.8 2.8-.2 4.7.7 5.7 2.8m2.8-4.4c-.1-2.7 1-4.6 3.4-5.8 1.2 2.4 1 4.5-.5 6.3m-2.2 4.8c2.6-.7 4.7-.1 6.2 2-2 1.9-4.1 2.4-6.4 1.4"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="brand-copy">
        <span className="brand-name">Cedar &amp; Co.</span>
      </span>
    </Link>
  );
}

export function AdminHeader() {
  return (
    <header className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:flex-nowrap sm:gap-5 sm:px-8 lg:px-10">
      <div className="flex min-w-0 items-center gap-3">
        <AdminBrand />
        <span className="border-l border-line pl-3 text-sm font-medium text-muted">
          LeadFlow
        </span>
      </div>
      <nav aria-label="Admin navigation" className="flex w-full shrink-0 items-center justify-between gap-3 sm:w-auto sm:justify-end">
        <Link
          className="inline-flex min-h-11 items-center text-base font-medium text-muted underline-offset-4 hover:text-brand hover:underline"
          href="/"
          rel="noopener noreferrer"
          target="_blank"
        >
          View public form
        </Link>
        <form action={logout}>
        <button
          className="min-h-11 rounded-full border border-line px-4 text-base font-semibold text-ink hover:border-brand hover:text-brand"
          type="submit"
        >
          Log out
        </button>
        </form>
      </nav>
    </header>
  );
}
