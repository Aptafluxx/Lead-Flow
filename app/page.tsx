"use client";

import { useEffect, useRef, useState } from "react";
import type { FocusEvent, FormEvent } from "react";
import {
  inquirySchema,
  type InquiryValues,
} from "@/lib/inquiry-schema";
import { ASSIGNED_TO_BY_SERVICE, TEAM_MEMBERS } from "@/lib/team";

type FieldName = "service" | "name" | "email" | "phone" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;
type FormStatus = "idle" | "sending" | "success" | "server-error" | "rate-limited";
type SubmittedInquiry = Pick<InquiryValues, "name" | "service" | "message">;

const fieldOrder: FieldName[] = ["service", "name", "email", "phone", "message"];

const initialValues: InquiryValues = {
  name: "",
  email: "",
  phone: "",
  service: "",
  message: "",
  honeypot: "",
};

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="field-error">
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" />
        <path d="M10 6v4.5M10 13.5h.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span>{message}</span>
    </p>
  );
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

export default function Home() {
  const [values, setValues] = useState<InquiryValues>(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<FormStatus>("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [person, setPerson] = useState("Our team");
  const [submittedInquiry, setSubmittedInquiry] =
    useState<SubmittedInquiry | null>(null);
  const serviceInputRef = useRef<HTMLInputElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const successHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (status === "success") {
      successHeadingRef.current?.focus();
    }
  }, [status]);

  function focusField(field: FieldName) {
    window.requestAnimationFrame(() => {
      const input = {
        service: serviceInputRef,
        name: nameInputRef,
        email: emailInputRef,
        phone: phoneInputRef,
        message: messageInputRef,
      }[field];
      input.current?.focus();
    });
  }

  function updateField(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    if (status === "server-error" || status === "rate-limited") {
      setStatus("idle");
      setServerMessage("");
    }
  }

  function validateField(name: FieldName, value: string) {
    const result = inquirySchema.shape[name].safeParse(value);
    setFieldErrors((current) => ({
      ...current,
      [name]: result.success ? undefined : result.error.issues[0]?.message,
    }));
  }

  function handleServiceBlur(event: FocusEvent<HTMLFieldSetElement>) {
    if (
      event.relatedTarget instanceof Node &&
      event.currentTarget.contains(event.relatedTarget)
    ) {
      return;
    }
    validateField("service", values.service);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const parsed = inquirySchema.safeParse(values);
    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const field of fieldOrder) {
        errors[field] = parsed.error.flatten().fieldErrors[field]?.[0];
      }
      setFieldErrors(errors);
      setStatus("idle");
      setServerMessage("");
      const firstInvalidField = fieldOrder.find((field) => errors[field]);
      if (firstInvalidField) {
        focusField(firstInvalidField);
      }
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
            "We’ve received several inquiries recently. Please wait a little while before trying again.",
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
          `${getResponseError(result) ?? "We couldn’t send your inquiry right now."} Please try again later.`,
        );
        setStatus("server-error");
        return;
      }

      setPerson(
        "assignedTo" in result && typeof result.assignedTo === "string"
          ? result.assignedTo
          : "Our team",
      );
      setSubmittedInquiry({
        name: parsed.data.name,
        service: parsed.data.service,
        message: parsed.data.message,
      });
      setValues(initialValues);
      setStatus("success");
    } catch {
      setServerMessage("We couldn’t send your inquiry. Please try again later.");
      setStatus("server-error");
    }
  }

  function startAnotherInquiry() {
    setValues(initialValues);
    setFieldErrors({});
    setServerMessage("");
    setSubmittedInquiry(null);
    setStatus("idle");
    focusField("service");
  }

  const isSuccess = status === "success";

  return (
    <>
      <a className="skip-link" href="#inquiry-form">
        Skip to the form
      </a>

      <div className="demo-bar">
        <div className="site-shell demo-bar-inner">
          <p>
            Demo project by Aptaflux. Cedar &amp; Co. is a fictional business. Send
            a test inquiry to see what the business sees.
          </p>
          <a href="#how-it-works">How it works</a>
        </div>
      </div>

      <header className="site-header site-shell">
        <a className="brand-lockup" href="/" aria-label="Cedar & Co. Cleaning home">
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
            <span className="brand-category">Cleaning</span>
          </span>
        </a>
        <a
          className="built-by-link"
          href="https://aptaflux.com"
          target="_blank"
          rel="noopener"
        >
          Built by Aptaflux
        </a>
      </header>

      <main>
        <div className="site-shell">
          <section className="hero-grid" aria-labelledby="hero-title">
            <div className="hero-copy">
              <h1 id="hero-title">Tell us what needs cleaning</h1>
              <p className="hero-intro">
                Pick a service, add a few details, and we&apos;ll reply within one
                business day.
              </p>

              <div className="team-list" aria-labelledby="team-title">
                <h2 id="team-title">Who replies</h2>
                <div className="team-row">
                  <span>Home and move-out cleaning</span>
                  <span>
                    {TEAM_MEMBERS[ASSIGNED_TO_BY_SERVICE["Home cleaning"]].name}
                  </span>
                </div>
                <div className="team-row">
                  <span>Office cleaning</span>
                  <span>
                    {TEAM_MEMBERS[ASSIGNED_TO_BY_SERVICE["Office cleaning"]].name}
                  </span>
                </div>
              </div>
            </div>

            <section className="inquiry-card" aria-label="Send an inquiry">
              <div
                className={`form-panel${isSuccess ? " panel-hidden" : ""}`}
                aria-hidden={isSuccess}
                inert={isSuccess}
              >
                <form
                  id="inquiry-form"
                  onSubmit={handleSubmit}
                  noValidate
                  className="inquiry-form"
                  tabIndex={-1}
                >
                  <fieldset
                    className="service-fieldset"
                    onBlur={handleServiceBlur}
                    aria-describedby={fieldErrors.service ? "service-error" : undefined}
                    aria-invalid={Boolean(fieldErrors.service)}
                  >
                    <legend>What do you need cleaned?</legend>
                    <div className="service-options">
                      {inquirySchema.shape.service.options.map((service, index) => (
                        <label className="service-option" key={service}>
                          <input
                            ref={index === 0 ? serviceInputRef : undefined}
                            className="service-radio"
                            type="radio"
                            name="service"
                            value={service}
                            checked={values.service === service}
                            onChange={(event) =>
                              updateField("service", event.target.value)
                            }
                            required
                          />
                          <span className="service-card">
                            <span className="service-indicator" aria-hidden="true">
                              <svg viewBox="0 0 20 20" fill="none">
                                <path
                                  d="m5 10 3.2 3.2L15.5 6"
                                  stroke="currentColor"
                                  strokeWidth="2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                            <span>{service}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                    {fieldErrors.service && (
                      <FieldError id="service-error" message={fieldErrors.service ?? ""} />
                    )}
                  </fieldset>

                  <div className="field">
                    <label htmlFor="name">Name</label>
                    <input
                      ref={nameInputRef}
                      autoComplete="name"
                      className="field-control"
                      id="name"
                      name="name"
                      onBlur={() => validateField("name", values.name)}
                      onChange={(event) => updateField("name", event.target.value)}
                      placeholder="Jane Smith"
                      aria-describedby={fieldErrors.name ? "name-error" : undefined}
                      aria-invalid={Boolean(fieldErrors.name)}
                      required
                      value={values.name}
                    />
                    {fieldErrors.name && (
                      <FieldError id="name-error" message={fieldErrors.name ?? ""} />
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="email">Email</label>
                    <input
                      ref={emailInputRef}
                      autoComplete="email"
                      className="field-control"
                      id="email"
                      name="email"
                      onBlur={() => validateField("email", values.email)}
                      onChange={(event) => updateField("email", event.target.value)}
                      placeholder="jane@example.com"
                      type="email"
                      aria-describedby={fieldErrors.email ? "email-error" : undefined}
                      aria-invalid={Boolean(fieldErrors.email)}
                      required
                      value={values.email}
                    />
                    {fieldErrors.email && (
                      <FieldError id="email-error" message={fieldErrors.email ?? ""} />
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="phone">
                      Phone <span className="optional-label">(optional)</span>
                    </label>
                    <input
                      ref={phoneInputRef}
                      autoComplete="tel"
                      className="field-control"
                      id="phone"
                      inputMode="tel"
                      name="phone"
                      onBlur={() => validateField("phone", values.phone ?? "")}
                      onChange={(event) => updateField("phone", event.target.value)}
                      placeholder="555-010-2040"
                      type="tel"
                      aria-describedby={fieldErrors.phone ? "phone-error" : undefined}
                      aria-invalid={Boolean(fieldErrors.phone)}
                      value={values.phone}
                    />
                    {fieldErrors.phone && (
                      <FieldError id="phone-error" message={fieldErrors.phone ?? ""} />
                    )}
                  </div>

                  <div className="field">
                    <label htmlFor="message">Anything we should know?</label>
                    <textarea
                      ref={messageInputRef}
                      className="field-control message-control"
                      id="message"
                      name="message"
                      onBlur={() => validateField("message", values.message)}
                      onChange={(event) => updateField("message", event.target.value)}
                      placeholder="A few details about your space"
                      aria-describedby={fieldErrors.message ? "message-error" : undefined}
                      aria-invalid={Boolean(fieldErrors.message)}
                      required
                      value={values.message}
                    />
                    {fieldErrors.message && (
                      <FieldError id="message-error" message={fieldErrors.message ?? ""} />
                    )}
                  </div>

                  <div
                    aria-hidden="true"
                    className="honeypot-field"
                  >
                    <label htmlFor="extra_field_7">Leave this field empty</label>
                    <input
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

                  {(status === "server-error" || status === "rate-limited") && (
                    <p className="server-message" role="alert">
                      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                        <circle
                          cx="10"
                          cy="10"
                          r="8"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        />
                        <path
                          d="M10 6v4.5M10 13.5h.01"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                      <span>{serverMessage}</span>
                    </p>
                  )}

                  <button
                    className="submit-button"
                    disabled={status === "sending"}
                    type="submit"
                  >
                    {status === "sending" ? (
                      <>
                        <span className="spinner" aria-hidden="true" />
                        Sending...
                      </>
                    ) : (
                      "Send inquiry"
                    )}
                  </button>
                </form>
              </div>

              <div
                className={`success-panel${isSuccess ? "" : " panel-hidden"}`}
                aria-hidden={!isSuccess}
                aria-live="polite"
                inert={!isSuccess}
              >
                <h2 ref={successHeadingRef} tabIndex={-1}>
                  Inquiry sent
                </h2>
                <p className="success-intro">
                  {person} will reply within one business day.
                </p>
                <h3>What happens next</h3>
                <ol className="success-steps">
                  <li>
                    <strong>Saved to the pipeline</strong>
                    <span>
                      Your inquiry is in the New column, assigned to {person}.
                    </span>
                  </li>
                  <li>
                    <strong>{person} is notified</strong>
                    <span>They get an email with all your details.</span>
                  </li>
                  <li>
                    <strong>24 hours without a reply</strong>
                    <span>The team gets a reminder.</span>
                  </li>
                  <li>
                    <strong>3 days after a quote</strong>
                    <span>You get a polite follow-up.</span>
                  </li>
                </ol>
                <details className="email-preview">
                  <summary>See the confirmation email</summary>
                  <div className="confirmation-preview">
                    <p className="preview-subject">
                      We got your inquiry,{" "}
                      {submittedInquiry?.name.trim().split(/\s+/)[0] ?? ""}
                    </p>
                    <p className="preview-intro">
                      Thanks for reaching out. Here&apos;s what you shared with us:
                    </p>
                    <div className="preview-field">
                      <strong>Service</strong>
                      <p>{submittedInquiry?.service}</p>
                    </div>
                    <div className="preview-field">
                      <strong>Your message</strong>
                      <p className="preview-message">{submittedInquiry?.message}</p>
                    </div>
                    <p className="preview-reply">
                      {person} will reply within one business day.
                    </p>
                  </div>
                </details>
                <p className="demo-note">
                  Demo: this is what a customer would receive. Real emails from
                  this system go to the Aptaflux inbox.
                </p>
                <button
                  className="secondary-button"
                  onClick={startAnotherInquiry}
                  type="button"
                >
                  Send another inquiry
                </button>
              </div>
            </section>
          </section>

          <section
            id="how-it-works"
            className="how-section"
            aria-labelledby="how-title"
          >
            <h2 id="how-title">What happens behind the form</h2>
            <div className="how-row">
              <h3>It lands in a pipeline</h3>
              <p>Every inquiry is saved and assigned to the right person.</p>
            </div>
            <div className="how-row">
              <h3>The team is told right away</h3>
              <p>
                The person who owns that service gets an email with a link to the
                inquiry.
              </p>
            </div>
            <div className="how-row">
              <h3>Nothing goes quiet</h3>
              <p>
                If an inquiry waits more than a day, the team gets a reminder. A
                quote with no answer gets a polite follow-up after three days.
              </p>
            </div>
            <div className="closing-row">
              <h3>Want this for your business?</h3>
              <a
                className="business-button"
                href="https://aptaflux.com/services/business-automation"
                target="_blank"
                rel="noopener"
              >
                Get this for your business
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M5 10h10m-4-4 4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </a>
            </div>
          </section>
        </div>
      </main>

      <footer className="site-footer">
        <div className="site-shell">
          <p>Demo project by Aptaflux. Not a real business.</p>
          <p>Demo: real emails from this system go to the Aptaflux inbox, so nobody receives mail by mistake.</p>
        </div>
      </footer>
    </>
  );
}
