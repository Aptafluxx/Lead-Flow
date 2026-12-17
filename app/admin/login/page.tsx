import Link from "next/link";
import { AdminBrand } from "@/app/admin/components/admin-header";
import { LoginForm } from "./login-form";

export default function AdminLoginPage() {
  return (
    <main className="admin-shell flex min-h-screen items-center justify-center bg-bg px-5 py-12">
      <section className="w-full max-w-[400px] rounded-2xl border border-line bg-surface p-7 sm:p-9">
        <header className="mb-8">
          <AdminBrand href="/" />
        </header>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">
          Owner login
        </h1>
        <p className="mt-2 text-base leading-6 text-muted">
          Sign in to see the pipeline for Cedar &amp; Co.
        </p>
        <LoginForm />
        <Link
          className="mt-4 inline-flex min-h-11 items-center text-base font-medium text-brand underline-offset-4 hover:underline"
          href="/"
        >
          Back to the public form
        </Link>
      </section>
    </main>
  );
}
