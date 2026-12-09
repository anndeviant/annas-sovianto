"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";

import { sendContactMessage, validateContact, type ContactInput } from "../../lib/contact";
import Logo from "./Logo";

type Status = "idle" | "sending" | "sent" | "error";

type MessageComposerProps = {
  recipient: string;
};

const spring = { type: "spring", stiffness: 260, damping: 24 } as const;

/**
 * iMessage-style contact form. Messages are stored in Supabase
 * (`contact_messages`, insert-only for visitors). After sending, the message
 * appears as a delivered bubble, followed by a short auto-reply.
 */
export default function MessageComposer({ recipient }: MessageComposerProps) {
  const id = useId();
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ name: string; message: string } | null>(null);
  const [replyReady, setReplyReady] = useState(false);

  useEffect(() => {
    if (status !== "sent") {
      return;
    }
    const timer = window.setTimeout(() => setReplyReady(true), 1600);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const values: ContactInput = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      subject: String(data.get("subject") ?? ""),
      message: String(data.get("message") ?? ""),
      website: String(data.get("website") ?? ""),
    };

    const problem = validateContact(values);
    if (problem) {
      setStatus("error");
      setError(problem);
      return;
    }

    setStatus("sending");
    setError(null);
    try {
      await sendContactMessage(values);
      form.reset();
      setSent({ name: values.name.trim(), message: values.message.trim() });
      setReplyReady(false);
      setStatus("sent");
    } catch (caught) {
      setStatus("error");
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    }
  }

  const firstName = recipient.split(/\s+/)[0];

  return (
    <div className="glass flex h-full flex-col overflow-hidden rounded-[32px]">
      {/* Title bar */}
      <div className="flex items-center justify-between border-b border-glow/10 px-5 py-4">
        <span className="text-sm font-medium text-dusk">Contact</span>
        <span className="text-[15px] font-semibold text-ink">New Message</span>
        <span className="flex items-center gap-1.5 text-xs font-medium text-haze">
          <span className="size-2 rounded-full bg-[#4ade80]" aria-hidden="true" />
          Online
        </span>
      </div>

      {/* To: row */}
      <div className="flex items-center gap-3 border-b border-glow/10 px-5 py-3">
        <span className="text-sm text-dusk">To:</span>
        <span className="inline-flex items-center gap-2 rounded-full bg-ink py-1 pl-1 pr-3 text-sm font-semibold text-[#010713]">
          <Logo size={22} alt="" className="rounded-[7px]" />
          {recipient}
        </span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {status === "sent" && sent ? (
          <motion.div
            key="thread"
            role="status"
            className="flex min-h-[420px] flex-1 flex-col gap-3 p-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <p className="text-center text-xs font-medium text-dusk">Today</p>
            <motion.div
              className="ml-auto max-w-[85%]"
              initial={{ opacity: 0, y: 30, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={spring}
            >
              <p className="fill-aurora whitespace-pre-line break-words rounded-[22px] rounded-br-[6px] px-4 py-2.5 text-[15px] leading-relaxed">
                {sent.message}
              </p>
              <p className="mt-1 text-right text-[11px] font-medium text-dusk">Delivered</p>
            </motion.div>

            <AnimatePresence mode="wait">
              {replyReady ? (
                <motion.p
                  key="reply"
                  className="max-w-[85%] rounded-[22px] rounded-bl-[6px] bg-glow/[0.1] px-4 py-2.5 text-[15px] leading-relaxed text-ink"
                  initial={{ opacity: 0, y: 16, scale: 0.92 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={spring}
                >
                  Thanks{sent.name ? `, ${sent.name.split(/\s+/)[0]}` : ""}! Your message landed safely. If you left an email,
                  I&apos;ll reply there soon.
                </motion.p>
              ) : (
                <motion.div
                  key="typing"
                  aria-label={`${firstName} is typing`}
                  className="flex w-fit items-center gap-1 rounded-[22px] rounded-bl-[6px] bg-glow/[0.1] px-4 py-3.5"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                >
                  {[0, 1, 2].map((dot) => (
                    <motion.span
                      key={dot}
                      className="size-2 rounded-full bg-haze"
                      animate={{ opacity: [0.3, 1, 0.3], y: [0, -3, 0] }}
                      transition={{ duration: 1, repeat: Infinity, delay: dot * 0.15 }}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            <button
              type="button"
              onClick={() => {
                setStatus("idle");
                setSent(null);
              }}
              className="mt-auto self-center rounded-full bg-glow/10 px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-glow/15"
            >
              Send another message
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            onSubmit={handleSubmit}
            noValidate
            className="flex flex-1 flex-col gap-4 p-4 md:p-5"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {/* Grouped inset list, iOS Settings style */}
            <div className="overflow-hidden rounded-[20px] bg-glow/[0.06] ring-1 ring-glow/10">
              <Row id={`${id}-name`} label="Name">
                <input id={`${id}-name`} name="name" required maxLength={100} autoComplete="name" placeholder="Your name" className={inputClass} />
              </Row>
              <Row id={`${id}-email`} label="Email" hint="optional">
                <input id={`${id}-email`} name="email" type="email" maxLength={200} autoComplete="email" placeholder="you@email.com" className={inputClass} />
              </Row>
              <Row id={`${id}-subject`} label="Subject" hint="optional" last>
                <input id={`${id}-subject`} name="subject" maxLength={150} placeholder="What's it about?" className={inputClass} />
              </Row>
            </div>

            <div className="flex flex-1 flex-col rounded-[20px] bg-glow/[0.06] p-4 ring-1 ring-glow/10 focus-within:ring-amber/60">
              <label htmlFor={`${id}-message`} className="sr-only">
                Message
              </label>
              <textarea
                id={`${id}-message`}
                name="message"
                required
                maxLength={5000}
                rows={5}
                data-lenis-prevent
                placeholder={`Say hi to ${firstName}…`}
                className="min-h-28 w-full flex-1 resize-none bg-transparent text-[15px] leading-relaxed text-ink placeholder:text-dusk focus:outline-none"
              />
            </div>

            {/* Honeypot */}
            <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
              <label htmlFor={`${id}-website`}>Website</label>
              <input id={`${id}-website`} name="website" tabIndex={-1} autoComplete="off" />
            </div>

            {status === "error" && error ? (
              <p role="alert" className="rounded-[16px] bg-[#4c0519]/60 px-4 py-3 text-sm font-medium text-[#fecdd3] ring-1 ring-[#fb7185]/30">
                {error}
              </p>
            ) : null}

            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-dusk">Leave an email if you&apos;d like a reply.</p>
              <button
                type="submit"
                disabled={status === "sending"}
                className="fill-aurora inline-flex h-12 shrink-0 items-center gap-2 rounded-full pl-5 pr-2 text-[15px] font-semibold shadow-[0_12px_30px_rgba(255,195,0,0.3)] transition-transform hover:scale-[1.03] disabled:opacity-70"
              >
                {status === "sending" ? "Sending…" : "Send"}
                <span className="grid size-8 place-items-center rounded-full bg-black/15">
                  {status === "sending" ? (
                    <motion.span
                      className="block size-4 rounded-full border-2 border-night border-t-transparent"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
                      aria-hidden="true"
                    />
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
                      <path d="M12 19V5M5 12l7-7 7 7" />
                    </svg>
                  )}
                </span>
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

const inputClass =
  "w-full min-w-0 bg-transparent py-3.5 text-right text-[15px] text-ink placeholder:text-dusk focus:outline-none";

function Row({
  children,
  hint,
  id,
  label,
  last = false,
}: {
  children: ReactNode;
  hint?: string;
  id: string;
  label: string;
  last?: boolean;
}) {
  return (
    <div className={`flex items-center gap-4 px-4 focus-within:bg-glow/[0.04] ${last ? "" : "border-b border-glow/10"}`}>
      <label htmlFor={id} className="shrink-0 text-[15px] font-medium text-ink">
        {label}
        {hint ? <span className="ml-1.5 text-xs font-normal text-dusk">{hint}</span> : null}
      </label>
      {children}
    </div>
  );
}
