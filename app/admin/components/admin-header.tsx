import Link from "next/link";
import { logout } from "@/app/admin/actions";

export function AdminHeader() {
  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-6 sm:px-8 lg:px-10">
      <Link href="/admin" className="flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-teal text-sm font-bold tracking-tight text-cream">
          C.
        </span>
        <span className="text-sm font-bold tracking-tight text-teal">
          Cedar <span className="font-normal text-muted">&amp; Co.</span>
        </span>
        <span className="hidden border-l border-line pl-3 text-xs font-medium text-muted sm:inline">
          LeadFlow
        </span>
      </Link>
      <form action={logout}>
        <button
          className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-teal transition hover:border-teal"
          type="submit"
        >
          Log out
        </button>
      </form>
    </header>
  );
}
