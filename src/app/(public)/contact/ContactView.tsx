"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Copy, Send } from "lucide-react";
import { toast } from "sonner";
import type { TurnstileInstance } from "@marsidev/react-turnstile";
import { useSubmitContact } from "../../../services/contactService";
import type { ContactLink } from "../../../types/contact";
import { Turnstile } from "../../../components/Turnstile";
import { apiErrorMessage } from "../../../lib/apiClient";
import { BlurIconSwap, MaskRise } from "../../../components/motion/primitives";

type FieldName = "name" | "email" | "subject" | "message";
type FieldErrors = Partial<Record<FieldName, string>>;
type SubmitPhase = "idle" | "sending" | "success";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const BACK_WAVE_PATH = "M0 0 Q13 -4 26 0 T52 0 T78 0 T104 0 L104 70 L0 70 Z";
const FRONT_WAVE_PATH = "M0 0 Q13 3.8 26 0 T52 0 T78 0 T104 0 L104 70 L0 70 Z";

function SendLiquidButton({ phase }: { phase: SubmitPhase }) {
  const clipId = `send-liquid-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const prefersReducedMotion = useReducedMotion();
  const isIdle = phase === "idle";
  const ariaLabel =
    phase === "sending"
      ? "Sending message"
      : phase === "success"
        ? "Message sent"
        : undefined;

  if (prefersReducedMotion) {
    return (
      <button
        type="submit"
        disabled={!isIdle}
        aria-label={ariaLabel}
        className={`inline-flex h-12 w-full items-center justify-center gap-2 rounded-[11px] border-none text-[13px] font-semibold transition-colors duration-150 ${
          isIdle
            ? "cursor-pointer bg-[var(--accent-coral)] text-[var(--accent-coral-fg)] hover:bg-[var(--accent-coral-hover)]"
            : phase === "success"
              ? "cursor-default bg-[var(--accent-coral)] text-[var(--accent-coral-fg)]"
              : "cursor-default bg-[var(--accent-coral)] text-[var(--accent-coral-fg)] opacity-75"
        }`}
        style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
      >
        {isIdle && (
          <>
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>Send message</span>
          </>
        )}
        {phase === "sending" && <span>Sending…</span>}
        {phase === "success" && (
          <>
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>Message sent</span>
          </>
        )}
      </button>
    );
  }

  return (
    <motion.button
      type="submit"
      disabled={!isIdle}
      aria-label={ariaLabel}
      initial={false}
      whileTap={isIdle ? { scale: 0.97 } : undefined}
      animate={
        isIdle
          ? { width: "100%", height: 48, borderRadius: 11, x: 0, rotate: 0 }
          : phase === "sending"
            ? { width: 52, height: 52, borderRadius: 9999, x: 0, rotate: 0 }
            : {
                width: 52,
                height: 52,
                borderRadius: 9999,
                x: [0, -5, 5, -3.5, 3.5, -1.5, 1.5, 0],
                rotate: [0, -7, 7, -4.5, 4.5, 0],
              }
      }
      transition={{
        width: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
        height: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
        borderRadius: { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
        x:
          phase === "success"
            ? { duration: 0.46, delay: 0.56, ease: "easeInOut" }
            : { duration: 0.2 },
        rotate:
          phase === "success"
            ? { duration: 0.46, delay: 0.56, ease: "easeInOut" }
            : { duration: 0.2 },
      }}
      className={`relative inline-flex items-center justify-center overflow-hidden border-[1.5px] text-[13px] font-semibold transition-[background-color,border-color] duration-300 ease-out ${
        isIdle
          ? "cursor-pointer border-transparent bg-[var(--accent-coral)] text-[var(--accent-coral-fg)] hover:bg-[var(--accent-coral-hover)]"
          : phase === "sending"
            ? "cursor-default border-[color-mix(in_srgb,var(--accent-coral)_40%,transparent)] bg-transparent"
            : "cursor-default border-[var(--accent-coral)] bg-transparent"
      }`}
      style={{ fontFamily: "var(--font-jetbrains-mono), monospace" }}
    >
      <AnimatePresence initial={false}>
        {isIdle ? (
          <motion.span
            key="idle-content"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Send message</span>
          </motion.span>
        ) : (
          <motion.span
            key="liquid-content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="pointer-events-none absolute inset-0 flex items-center justify-center"
          >
            <svg
              viewBox="0 0 52 52"
              className="pointer-events-none absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <defs>
                <clipPath id={clipId}>
                  <circle cx="26" cy="26" r="24.5" />
                </clipPath>
              </defs>
              <g clipPath={`url(#${clipId})`}>
                <motion.g
                  initial={{ y: 52 }}
                  animate={{ y: phase === "success" ? -8 : 16 }}
                  transition={
                    phase === "success"
                      ? { duration: 0.38, ease: [0.22, 1, 0.36, 1] }
                      : { duration: 1.1, ease: "easeOut" }
                  }
                >
                  <motion.path
                    d={BACK_WAVE_PATH}
                    fill="color-mix(in srgb, var(--accent-coral) 42%, transparent)"
                    animate={{ x: [0, -52] }}
                    transition={{ repeat: Infinity, duration: 1.6, ease: "linear" }}
                  />
                </motion.g>
                <motion.g
                  initial={{ y: 52 }}
                  animate={{ y: phase === "success" ? -8 : 20 }}
                  transition={
                    phase === "success"
                      ? { duration: 0.38, ease: [0.22, 1, 0.36, 1] }
                      : { duration: 1.1, ease: "easeOut" }
                  }
                >
                  <motion.path
                    d={FRONT_WAVE_PATH}
                    fill="var(--accent-coral)"
                    animate={{ x: [-52, 0] }}
                    transition={{ repeat: Infinity, duration: 1.25, ease: "linear" }}
                  />
                </motion.g>
              </g>
              {phase === "success" && (
                <motion.path
                  d="M16.5 26.5 L23 33 L36 19.5"
                  fill="none"
                  stroke="var(--accent-coral-fg)"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{
                    pathLength: { duration: 0.34, delay: 0.28, ease: [0.22, 1, 0.36, 1] },
                    opacity: { duration: 0.08, delay: 0.28 },
                  }}
                />
              )}
            </svg>
            {phase === "sending" && (
              <motion.span
                initial={{ opacity: 0, x: -4, y: 4, scale: 0.7 }}
                animate={{
                  opacity: [0, 1, 1, 0.2],
                  x: [-4, 0, 5, 10],
                  y: [4, 0, -5, -10],
                  scale: [0.7, 1, 0.9, 0.5],
                }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 inline-flex items-center justify-center text-[var(--accent-coral)]"
              >
                <Send className="h-[18px] w-[18px]" aria-hidden="true" />
              </motion.span>
            )}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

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
  const resetTimerRef = useRef<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    turnstileToken: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitPhase, setSubmitPhase] = useState<SubmitPhase>("idle");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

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

    setSubmitPhase("sending");
    submit(
      {
        ...form,
        turnstileToken: ignoreTurnstile ? "xyz" : form.turnstileToken,
      },
      {
        onSuccess: () => {
          const message = "Message sent! I'll get back to you soon.";
          toast.success(message);
          setForm({ name: "", email: "", subject: "", message: "", turnstileToken: "" });
          setErrors({});
          turnstileRef.current?.reset();
          setSubmitPhase("success");
          if (resetTimerRef.current !== null) {
            window.clearTimeout(resetTimerRef.current);
          }
          resetTimerRef.current = window.setTimeout(() => {
            setSubmitPhase("idle");
            resetTimerRef.current = null;
          }, 2400);
        },
        onError: (error) => {
          setSubmitPhase("idle");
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
        <section data-tone="base">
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
                    className="group/row flex items-center justify-between gap-4 py-6 px-1 border-b border-border transition-opacity duration-200 group-hover/links:opacity-50 hover:!opacity-100"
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
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[var(--subtle)] transition-[color,transform,background-color] duration-200 hover:bg-[var(--hover-bg)] group-hover/row:text-[var(--accent-coral)]"
                      >
                        <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5" aria-hidden="true" />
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

              {formError && (
                <p
                  role="alert"
                  aria-live="polite"
                  className="text-[12.5px] leading-[1.55] m-0"
                  style={{ color: "var(--accent-coral)" }}
                >
                  {formError}
                </p>
              )}

              <div className="mt-1 flex min-h-[52px] items-center justify-center">
                <SendLiquidButton phase={submitPhase} />
              </div>
            </motion.form>
          </div>
        </section>
      </main>
    </div>
  );
}
