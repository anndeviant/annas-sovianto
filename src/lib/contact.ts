import { getSupabaseClient } from "./supabase";

export type ContactInput = {
  name: string;
  email: string;
  subject: string;
  message: string;
  /** Honeypot: hidden from people, bots tend to fill it. */
  website: string;
};

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Mirrors the checks in supabase/contact_messages.sql. */
export function validateContact(input: ContactInput): string | null {
  const name = input.name.trim();
  const email = input.email.trim();
  const message = input.message.trim();
  if (!name || name.length > 100) return "Please enter your name (max 100 characters).";
  if (email && (!EMAIL_PATTERN.test(email) || email.length > 200)) {
    return "Please enter a valid email address, or leave it empty.";
  }
  if (input.subject.trim().length > 150) return "Subject is too long (max 150 characters).";
  if (!message || message.length > 5000) return "Please write a message (max 5000 characters).";
  return null;
}

/**
 * Inserts straight into `contact_messages` with the anon key. RLS on that
 * table allows INSERT only, so visitors can never read other messages.
 */
export async function sendContactMessage(input: ContactInput): Promise<void> {
  if (input.website.trim()) return; // bot: pretend it worked

  const error = validateContact(input);
  if (error) throw new Error(error);

  const supabase = getSupabaseClient();
  if (!supabase) throw new Error("Messaging is temporarily unavailable.");

  const { error: insertError } = await supabase.from("contact_messages").insert({
    name: input.name.trim(),
    email: input.email.trim() || null,
    subject: input.subject.trim() || null,
    message: input.message.trim(),
  });

  if (insertError) throw new Error("Could not send your message. Please try again later.");
}
