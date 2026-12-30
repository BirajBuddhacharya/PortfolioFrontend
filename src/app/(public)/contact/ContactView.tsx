"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { toast } from "sonner";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { useSubmitContact } from "../../../services/contactService";
import type { ContactLink } from "../../../types/contact";
import { Turnstile } from "../../../components/Turnstile";
import { apiErrorMessage } from "../../../lib/apiClient";
import { BlurIconSwap, MaskRise, ScrambleText } from "../../../components/motion/primitives";

type FieldName = "name" | "email" | "subject" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="text-[11.5px] leading-[1.5]"
      style={{ color: "var(--accent-coral)", margin: "2px 0 0" }}
    >
      {message}
    </p>
  );
}

export function ContactView({ links }: { links: ContactLink[] }) {
  const { mutate: submit, isPending } = useSubmitContact();
  const turnstileRef = useRef<TurnstileInstance>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    turnstileToken: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [statusMessage, setStatusMessage] = useState("");
  const [formError, setFormError] = useState("");

  const ignoreTurnstile = process.env.NEXT_PUBLIC_IGNORE_TURNSTILE === "true";

  const copyValue = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success("Copied to clipboard");
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1600);
    } catch {
      toast.error("Could not copy automatically");
    }
  };

  const setField = (field: FieldName, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!form.name.trim()) next.name = "Please enter your name.";
    if (!form.email.trim()) {
      next.email = "Please enter your email address.";
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      next.email = "Please enter a valid email address.";
    }
    if (!form.subject.trim()) next.subject = "Please add a subject.";
    if (!form.message.trim()) next.message = "Please write a message.";
    return next;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage("");
    setFormError("");

    const nextErrors = validate();
    setErrors(nextErrors);
    const firstInvalid = (["name", "email", "subject", "message"] as const).find(
      (field) => nextErrors[field],
    );
    if (firstInvalid) {
      document.getElementById(`contact-${firstInvalid}`)?.focus();
      return;
    }

    if (!ignoreTurnstile && !form.turnstileToken) {
      setFormError("Please complete the captcha before sending.");
      return;
    }

    submit(
      {
        ...form,
        turnstileToken: ignoreTurnstile ? "xyz" : form.turnstileToken,
      },
      {
        onSuccess: () => {
          const message = "Message sent! I'll get back to you soon.";
          setStatusMessage(message);
          toast.success(message);
          setForm({ name: "", email: "", subject: "", message: "", turnstileToken: "" });
          setErrors({});
          turnstileRef.current?.reset();
        },
        onError: (error) => {
          const response = (
            error as unknown as {
              response?: { status?: number; headers?: Record<string, string> };
            }
          ).response;
          if (response?.status === 429) {
            const retryAfter = Number(response?.headers?.["retry-after"]);
            const wait =
              Number.isFinite(retryAfter) && retryAfter > 0
                ? ` Please try again in about ${Math.max(1, Math.ceil(retryAfter / 60))} minute${retryAfter > 60 ? "s" : ""}.`
                : " Please try again shortly.";
            setFormError(`Too many messages have been sent from this connection.${wait}`);
            return;
          }
          setFormError(apiErrorMessage(error));
        },
      },
    );
  };

  const inputStyle: React.CSSProperties = {
    background: "var(--surface2)",
    border: "1px solid var(--border-color)",
    borderRadius: 10,
    padding: "13px 15px",
    color: "var(--text)",
    fontFamily: "var(--font-sora), system-ui, sans-serif",
    fontSize: 15,
    outline: "none",
    width: "100%",
    transition: "border-color 0.15s",
  };

  const invalidStyle: React.CSSProperties = { borderColor: "rgba(255,107,107,0.65)" };
  const focus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.target.style.borderColor = "var(--accent-coral)";
  };
  const blur = (
    e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
    invalid: boolean,
  ) => {
    e.target.style.borderColor = invalid ? "rgba(255,107,107,0.65)" : "var(--border-color)";
  };

  return (
    <div style={{ color: "var(--text)", minHeight: "100vh", overflowX: "clip" }}>
      <main className="relative z-10 max-w-[1080px] mx-auto px-6 sm:px-7 pt-[130px] sm:pt-[165px]">
        <section data-tone="warm">
          <div
            className="text-[12px] uppercase tracking-[0.14em] mb-4"
            style={{ fontFamily: "var(--font-jetbrains-mono), monospace", color: "var(--accent-coral)" }}
          >
            <ScrambleText text="contact" />
          </div>
          <h1
            className="mb-12"
            style={{
              fontFamily: "var(--font-space-grotesk), sans-serif",
              fontSize: "clamp(40px, 6.8vw, 84px)",
              lineHeight: 0.98,
              letterSpacing: "-0.045em",
              fontWeight: 600,
              color: "var(--text)",
              margin: "0 0 48px",
            }}
          >
            <MaskRise delay={0.05} duration={0.72}>
              Let&apos;s connect<span style={{ color: "var(--accent-coral)" }}>.</span>
            </MaskRise>
          </h1>

          <div
            className="grid gap-12 items-start pb-8"
            style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}
          >
            <motion.div
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
              className="group/links flex flex-col border-t border-border"
            >
              {links.map((c, i) => {
                const isCopied = copiedKey === String(i);
                const isEmail = c.label.toLowerCase().includes("email") || c.href.startsWith("mailto:");
                return (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-4 py-6 px-1 border-b border-border transition-opacity duration-200 group-hover/links:opacity-50 hover:!opacity-100"
                  >
                    <a
                      href={c.href}
                      target={c.href.startsWith("http") ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="flex-1 min-w-0"
                      style={{ color: "inherit" }}
                    >
                      <div
                        className="text-[11px] uppercase tracking-[0.12em] mb-1.5"
                        style={{ fontFamily: "var(--font-jetbrains-mono), monospace", color: "var(--subtle)" }}
                      >
                        {c.label}
                      </div>
                      <div className="text-[16px] truncate" style={{ color: "var(--text)" }}>
                        {c.value}
                      </div>
                    </a>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isEmail && (
                        <motion.button
                          type="button"
                          aria-label={`Copy ${c.label}`}
                          whileTap={{ scale: 0.9 }}
                          animate={isCopied ? { scale: [1, 1.14, 1] } : { scale: 1 }}
                          transition={{ duration: 0.22 }}
                          onClick={() => copyValue(String(i), c.value)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-border transition-colors duration-150 hover:border-[var(--accent-coral)] cursor-pointer"
                          style={{ color: isCopied ? "#10B981" : "var(--dim)" }}
                        >
                          <BlurIconSwap iconKey={isCopied ? "check" : "copy"}>
                            {isCopied ? (
                              <Check className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Copy className="h-4 w-4" aria-hidden="true" />
                            )}
                          </BlurIconSwap>
                        </motion.button>
                      )}
                      <a
                        href={c.href}
                        target={c.href.startsWith("http") ? "_blank" : undefined}
                        rel="noopener noreferrer"
                        aria-label={`Open ${c.label}`}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-150 hover:bg-[var(--hover-bg)]"
                        style={{ color: "var(--accent-coral)" }}
                      >
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </motion.div>

            <motion.form
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              onSubmit={handleSubmit}
              noValidate
              aria-busy={isPending}
              className="flex flex-col gap-[18px] border border-border rounded-[20px] p-7 sm:p-8"
              style={{ background: "var(--surface)" }}
            >
              {(["name", "email", "subject"] as const).map((field) => (
                <div key={field} className="flex flex-col gap-2">
                  <label
                    htmlFor={`contact-${field}`}
                    className="text-[11px] uppercase tracking-[0.1em]"
                    style={{ fontFamily: "var(--font-jetbrains-mono), monospace", color: "var(--dim)" }}
                  >
                    {field}
                  </label>
                  <input
                    id={`contact-${field}`}
                    name={field}
                    type={field === "email" ? "email" : "text"}
                    inputMode={field === "email" ? "email" : undefined}
                    autoComplete={field === "subject" ? "off" : field}
                    required
                    aria-invalid={Boolean(errors[field])}
                    aria-describedby={errors[field] ? `contact-${field}-error` : undefined}
                    placeholder={
                      field === "name"
                        ? "Your name"
                        : field === "email"
                          ? "you@company.com"
                          : "What is this about?"
                    }
                    value={form[field]}
                    onChange={(e) => setField(field, e.target.value)}
                    style={{ ...inputStyle, ...(errors[field] ? invalidStyle : {}) }}
                    onFocus={focus}
                    onBlur={(e) => blur(e, Boolean(errors[field]))}
                  />
                  <FieldError id={`contact-${field}-error`} message={errors[field]} />
                </div>
              ))}

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="contact-message"
                  className="text-[11px] uppercase tracking-[0.1em]"
                  style={{ fontFamily: "var(--font-jetbrains-mono), monospace", color: "var(--dim)" }}
                >
                  Message
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  autoComplete="off"
                  required
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "contact-message-error" : undefined}
                  placeholder="What are you building?"
                  value={form.message}
                  onChange={(e) => setField("message", e.target.value)}
                  style={{ ...inputStyle, ...(errors.message ? invalidStyle : {}), resize: "vertical" }}
                  onFocus={focus}
                  onBlur={(e) => blur(e, Boolean(errors.message))}
                />
                <FieldError id="contact-message-error" message={errors.message} />
              </div>

              {!ignoreTurnstile && (
                <Turnstile
                  ref={turnstileRef}
                  onSuccess={(token) => setForm((prev) => ({ ...prev, turnstileToken: token }))}
                  onExpire={() => setForm((prev) => ({ ...prev, turnstileToken: "" }))}
                />
              )}

              {(statusMessage || formError) && (
                <p
                  role={formError ? "alert" : "status"}
                  aria-live="polite"
                  className="text-[12.5px] leading-[1.55] m-0"
                  style={{ color: formError ? "var(--accent-coral)" : "#10B981" }}
                >
                  {formError || statusMessage}
                </p>
              )}

              <motion.button
                type="submit"
                disabled={isPending}
                whileTap={isPending ? undefined : { scale: 0.97 }}
                animate={statusMessage ? { scale: [1, 1.03, 1] } : { scale: 1 }}
                transition={{ duration: 0.22 }}
                className="mt-1 min-h-[48px] py-[14px] border-none rounded-[11px] text-[13px] font-semibold cursor-pointer transition-colors duration-150 disabled:opacity-60"
                style={{
                  background: "var(--accent-coral)",
                  color: "var(--accent-coral-fg)",
                  fontFamily: "var(--font-jetbrains-mono), monospace",
                }}
                onMouseEnter={(e) => {
                  if (!isPending) (e.currentTarget as HTMLElement).style.background = "var(--accent-coral-hover)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.background = "var(--accent-coral)";
                }}
              >
                {isPending ? "Sending…" : "Send message"}
              </motion.button>
            </motion.form>
          </div>
        </section>
      </main>
    </div>
  );
}
