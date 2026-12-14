"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  inquirySchema,
  type InquiryValues,
} from "@/lib/inquiry-schema";

type FieldName = "name" | "email" | "phone" | "service" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;
type FormStatus =
  | "idle"
  | "sending"
  | "success"
  | "server-error"
  | "rate-limited";

const initialValues: InquiryValues = {
  name: "",
  email: "",
  phone: "",
  service: "",
  message: "",
  honeypot: "",
};

const inputClassName =
  "mt-2 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm text-ink outline-none transition placeholder:text-muted focus:border-teal focus:ring-2 focus:ring-teal/15 aria-invalid:border-error";

export default function Home() {
  const [values, setValues] = useState<InquiryValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<FormStatus>("idle");
  const [serverMessage, setServerMessage] = useState("");

  function updateField(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    if (
      status === "server-error" ||
      status === "rate-limited" ||
      status === "success"
    ) {
      setStatus("idle");
      setServerMessage("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = inquirySchema.safeParse(values);
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const field of ["name", "email", "phone", "service", "message"] as const) {
        errors[field] = parsed.error.flatten().fieldErrors[field]?.[0];
      }
      setFieldErrors(errors);
      setStatus("idle");
      setServerMessage("");
      return;
    }

    setFieldErrors({});
    setServerMessage("");
    setStatus("sending");

    try {
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result: unknown = await response.json();

      if (response.status === 429) {
        setServerMessage(
          getResponseError(result) ??
            "Too many inquiries have been sent. Please try again later.",
        );
        setStatus("rate-limited");
        return;
      }

      if (
        !response.ok ||
        typeof result !== "object" ||
        result === null ||
        !("ok" in result) ||
        result.ok !== true
      ) {
        setServerMessage(
          getResponseError(result) ??
            "We couldn’t send your inquiry right now. Please try again.",
        );
        setStatus("server-error");
        return;
      }

      setValues(initialValues);
      setStatus("success");
    } catch {
      setServerMessage("We couldn’t send your inquiry right now. Please try again.");
      setStatus("server-error");
    }
  }

  function fieldError(name: FieldName) {
    return fieldErrors[name] ? (
      <span className="mt-1.5 block text-xs font-medium text-error">
        {fieldErrors[name]}
      </span>
    ) : null;
  }

  function getResponseError(result: unknown) {
    if (
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "string"
    ) {
      return result.error;
    }

    return null;
  }

  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8 lg:px-10">
        <a href="/" className="flex items-center gap-3" aria-label="Cedar and Co. home">
          <span className="flex size-10 items-center justify-center rounded-full bg-teal text-sm font-bold tracking-tight text-cream">
            C.
          </span>
          <span className="text-sm font-bold tracking-tight text-teal">
            Cedar <span className="font-normal text-muted">&amp; Co.</span>
          </span>
        </a>
        <span className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-muted sm:block">
          Thoughtful home care
        </span>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-5 pb-16 pt-8 sm:px-8 md:grid-cols-[0.9fr_1.1fr] md:gap-16 md:py-16 lg:px-10 lg:gap-24">
        <section className="max-w-lg">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface/70 px-3 py-1.5 text-xs font-semibold text-teal">
            <span className="size-1.5 rounded-full bg-teal" />
            A calmer kind of clean
          </div>
          <h1 className="max-w-md text-4xl font-semibold leading-[1.12] tracking-[-0.045em] text-teal sm:text-5xl lg:text-6xl">
            Come home to a little more calm.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-muted sm:text-lg sm:leading-8">
            A fresh space makes room for what matters. Tell us what you need
            and we’ll be in touch to make a plan that feels right for you.
          </p>

          <div className="mt-10 border-t border-line pt-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
              A simple start
            </p>
            <div className="mt-5 flex items-start gap-4">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal/10 text-xs font-bold text-teal">
                01
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">Share a few details</p>
                <p className="mt-1 text-sm leading-6 text-muted">
                  Let us know about your space and the service you have in mind.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="inquiry-title"
          className="rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-9"
        >
          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal">
              Let’s get acquainted
            </p>
            <h2
              id="inquiry-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-ink"
            >
              Tell us what you need
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted">
              Fill out the form and we’ll follow up with you soon.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div
              aria-hidden="true"
              className="absolute -left-[10000px] h-px w-px overflow-hidden"
            >
              <label htmlFor="extra_field_7">Leave this field empty</label>
              <input
                aria-hidden="true"
                autoComplete="off"
                id="extra_field_7"
                name="extra_field_7"
                onChange={(event) =>
                  setValues((current) => ({
                    ...current,
                    honeypot: event.target.value,
                  }))
                }
                tabIndex={-1}
                value={values.honeypot}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="text-sm font-semibold text-ink">
                  Your name
                </label>
                <input
                  autoComplete="name"
                  className={inputClassName}
                  id="name"
                  name="name"
                  onChange={(event) => updateField("name", event.target.value)}
                  placeholder="Jane Smith"
                  aria-describedby={fieldErrors.name ? "name-error" : undefined}
                  aria-invalid={Boolean(fieldErrors.name)}
                  required
                  value={values.name}
                />
                {fieldErrors.name && (
                  <span id="name-error">{fieldError("name")}</span>
                )}
              </div>

              <div>
                <label htmlFor="email" className="text-sm font-semibold text-ink">
                  Email address
                </label>
                <input
                  autoComplete="email"
                  className={inputClassName}
                  id="email"
                  name="email"
                  onChange={(event) => updateField("email", event.target.value)}
                  placeholder="jane@example.com"
                  type="email"
                  aria-describedby={fieldErrors.email ? "email-error" : undefined}
                  aria-invalid={Boolean(fieldErrors.email)}
                  required
                  value={values.email}
                />
                {fieldErrors.email && (
                  <span id="email-error">{fieldError("email")}</span>
                )}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="phone" className="text-sm font-semibold text-ink">
                  Phone <span className="font-normal text-muted">(optional)</span>
                </label>
                <input
                  autoComplete="tel"
                  className={inputClassName}
                  id="phone"
                  name="phone"
                  onChange={(event) => updateField("phone", event.target.value)}
                  placeholder="(555) 000-0000"
                  type="tel"
                  aria-describedby={fieldErrors.phone ? "phone-error" : undefined}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  value={values.phone}
                />
                {fieldErrors.phone && (
                  <span id="phone-error">{fieldError("phone")}</span>
                )}
              </div>

              <div>
                <label htmlFor="service" className="text-sm font-semibold text-ink">
                  Service
                </label>
                <select
                  className={`${inputClassName} appearance-none`}
                  id="service"
                  name="service"
                  onChange={(event) => updateField("service", event.target.value)}
                  aria-describedby={fieldErrors.service ? "service-error" : undefined}
                  aria-invalid={Boolean(fieldErrors.service)}
                  required
                  value={values.service}
                >
                  <option value="">Choose a service</option>
                  <option value="Home cleaning">Home cleaning</option>
                  <option value="Office cleaning">Office cleaning</option>
                  <option value="Move-out cleaning">Move-out cleaning</option>
                </select>
                {fieldErrors.service && (
                  <span id="service-error">{fieldError("service")}</span>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="message" className="text-sm font-semibold text-ink">
                How can we help?
              </label>
              <textarea
                className={`${inputClassName} min-h-32 resize-y`}
                id="message"
                name="message"
                onChange={(event) => updateField("message", event.target.value)}
                placeholder="Tell us a little about your space and what you’re looking for."
                aria-describedby={fieldErrors.message ? "message-error" : undefined}
                aria-invalid={Boolean(fieldErrors.message)}
                required
                value={values.message}
              />
              {fieldErrors.message && (
                <span id="message-error">{fieldError("message")}</span>
              )}
            </div>

            <div aria-live="polite" className="min-h-5 text-sm">
              {status === "success" && (
                <p className="font-medium text-success">
                  Thank you — your inquiry has been sent. We’ll be in touch soon.
                </p>
              )}
              {status === "server-error" && (
                <p className="font-medium text-error">
                  {serverMessage}
                </p>
              )}
              {status === "rate-limited" && (
                <p className="font-medium text-error">
                  {serverMessage}
                </p>
              )}
            </div>

            <button
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal px-5 py-3.5 text-sm font-semibold text-cream transition hover:bg-teal-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal disabled:cursor-not-allowed disabled:opacity-60"
              disabled={status === "sending"}
              type="submit"
            >
              {status === "sending"
                ? "Sending your inquiry…"
                : status === "success"
                  ? "Send another inquiry"
                  : "Send inquiry"}
              {status !== "sending" && <span aria-hidden="true">→</span>}
            </button>
            <p className="text-center text-xs leading-5 text-muted">
              We’ll only use your details to respond to your inquiry.
            </p>
          </form>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl border-t border-line px-5 py-5 text-center text-xs text-muted sm:px-8 lg:px-10">
        Demo project by Aptaflux. Not a real business.
      </footer>
    </div>
  );
}
