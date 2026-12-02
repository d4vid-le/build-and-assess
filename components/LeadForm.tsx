"use client";

import { useState, type FormEvent } from "react";
import styles from "./LeadForm.module.css";

/**
 * Lead capture — wires to your CRM/form backend via env at build time:
 *   NEXT_PUBLIC_LEAD_ENDPOINT=https://formspree.io/f/xxxx   (POSTs JSON)
 * Without an endpoint it falls back to a pre-filled mailto: draft.
 * Replace LEAD_EMAIL with the real inbox before going live.
 */
const LEAD_EMAIL = "hello@buildandassess.com";

type Status = "idle" | "sending" | "success" | "error";

export default function LeadForm() {
  const [status, setStatus] = useState<Status>("idle");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());
    setStatus("sending");

    const endpoint = process.env.NEXT_PUBLIC_LEAD_ENDPOINT;
    try {
      if (endpoint) {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
      } else {
        // Fallback: open a pre-filled draft in the visitor's mail app
        const body = Object.entries(data)
          .map(([k, v]) => `${k}: ${v}`)
          .join("\n");
        const href = `mailto:${LEAD_EMAIL}?subject=${encodeURIComponent(
          "Assessment request — " + (data.name ?? ""),
        )}&body=${encodeURIComponent(body)}`;
        window.location.href = href;
      }
      setStatus("success");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className={styles.wrap}>
        <div className={styles.done}>
          <div className={styles.doneMark}>✓</div>
          <h3>Request received.</h3>
          <p>
            We&apos;ll walk your project and get back to you within one business day — with a
            straight answer on scope, schedule and standards.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form className={styles.wrap} onSubmit={onSubmit}>
      <div className={styles.kicker}>Free walkthrough assessment</div>
      <h3>Ready to break ground?</h3>
      <p className={styles.sub}>
        Tell us about the project. No obligation — just a clear read on what it takes.
      </p>

      <div className={styles.row}>
        <label>
          <span>Name *</span>
          <input name="name" type="text" required autoComplete="name" placeholder="Jane Doe" />
        </label>
        <label>
          <span>Email *</span>
          <input
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="jane@company.com"
          />
        </label>
      </div>

      <div className={styles.row}>
        <label>
          <span>Phone</span>
          <input name="phone" type="tel" autoComplete="tel" placeholder="(555) 000-0000" />
        </label>
        <label>
          <span>Project type</span>
          <select name="projectType" defaultValue="">
            <option value="" disabled>
              Select…
            </option>
            <option>Renovation</option>
            <option>New build</option>
            <option>Tenant improvement</option>
            <option>Service & repair</option>
            <option>Other</option>
          </select>
        </label>
      </div>

      <label className={styles.full}>
        <span>What are you planning?</span>
        <textarea
          name="message"
          rows={3}
          placeholder="Scope, location, timeline — anything helps."
        />
      </label>

      <button type="submit" disabled={status === "sending"}>
        {status === "sending" ? "Sending…" : "Request my assessment →"}
      </button>

      {status === "error" && (
        <div className={styles.err}>
          Something went wrong — email us directly at {LEAD_EMAIL}
        </div>
      )}
    </form>
  );
}
