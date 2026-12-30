"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ChevronIcon, CloseIcon, PlusIcon, SendIcon, TicketIcon } from "@/components/icons";
import { Notice } from "@/components/ui/Notice";
import { createTicket } from "@/lib/tickets/actions";
import type { SupportTicket, TicketCategory } from "@/lib/tickets/types";
import { useI18n } from "@/lib/i18n/client";
import { SupportAvatar, TicketCategoryIcon, TicketStatusBadge, ticketDate } from "./TicketDesign";

const CATEGORIES: TicketCategory[] = ["technical", "billing", "courses", "account", "other"];

export function TicketsView({ tickets }: { tickets: SupportTicket[] }) {
  const { m, locale } = useI18n();
  const t = m.account.helpPage.tickets;
  const router = useRouter();
  const [showForm, setShowForm] = useState(tickets.length === 0);
  const [category, setCategory] = useState<TicketCategory>("technical");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const fa = locale === "fa";
  const cancel = fa ? "انصراف" : "Cancel";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError(false);
    try {
      const result = await createTicket(category, subject, message);
      if (!result.ok) return setError(true);
      router.push(`/account/help/tickets/${result.id}`);
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="kf-ticket-stack">
      {showForm ? (
        <form onSubmit={onSubmit} className="kf-ticket-form">
          <div className="kf-ticket-form-head">
            <SupportAvatar />
            <div><h2>{t.newTicket}</h2><p>{t.subtitle}</p></div>
            {tickets.length > 0 && <button type="button" className="kf-ticket-icon-button" aria-label={cancel} onClick={() => setShowForm(false)} disabled={saving}><CloseIcon width={18} height={18} /></button>}
          </div>
          {error && <Notice tone="error">{t.error}</Notice>}
          <label className="kf-ticket-field">
            <span>{t.category}</span>
            <span className="kf-ticket-select-wrap">
              <TicketCategoryIcon category={category} />
              <select value={category} onChange={(e) => setCategory(e.target.value as TicketCategory)}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{t.categories[c]}</option>)}
              </select>
              <ChevronIcon className="kf-ticket-select-chevron" width={16} height={16} aria-hidden="true" />
            </span>
          </label>
          <label className="kf-ticket-field">
            <span>{t.subject}</span>
            <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={t.subjectPlaceholder} dir="auto" required />
          </label>
          <label className="kf-ticket-field">
            <span>{t.message}</span>
            <textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder={t.messagePlaceholder} dir="auto" required />
          </label>
          <div className="kf-ticket-actions">
            <button className="kf-ticket-primary" type="submit" disabled={saving || !subject.trim() || !message.trim()} aria-busy={saving}>
              <SendIcon width={18} height={18} aria-hidden="true" />{saving ? (fa ? "در حال ثبت…" : "Submitting…") : t.submit}
            </button>
            {tickets.length > 0 && <button type="button" className="kf-ticket-secondary" disabled={saving} onClick={() => setShowForm(false)}>{cancel}</button>}
          </div>
        </form>
      ) : (
        <>
          <section className="kf-ticket-hero">
            <div className="kf-ticket-hero-intro">
              <SupportAvatar />
              <div><h2>{fa ? "چطور می‌تونیم کمکت کنیم؟" : "We're here to help"}</h2><p>{t.subtitle}</p></div>
            </div>
            <button type="button" onClick={() => { setError(false); setShowForm(true); }} className="kf-ticket-primary">
              <PlusIcon width={19} height={19} aria-hidden="true" />{t.newTicket}
            </button>
          </section>
          <section className="kf-ticket-list-section">
            <div className="kf-ticket-section-title"><h2>{fa ? "درخواست‌های من" : "My tickets"}</h2><span>{new Intl.NumberFormat(fa ? "fa-IR" : "en-US").format(tickets.length)}</span></div>
            {tickets.length === 0 ? (
              <div className="kf-ticket-empty"><TicketIcon width={30} height={30} /><p>{t.empty}</p></div>
            ) : (
              <ul className="kf-ticket-list">
                {tickets.map((ticket) => (
                  <li key={ticket.id}>
                    <Link href={`/account/help/tickets/${ticket.id}`} className="kf-ticket-row">
                      <TicketCategoryIcon category={ticket.category} />
                      <div className="kf-ticket-row-copy">
                        <p className="kf-ticket-category">{t.categories[ticket.category]}</p>
                        <h3><bdi>{ticket.subject}</bdi></h3>
                        <time dateTime={ticket.updated_at}>{ticketDate(ticket.updated_at, locale)}</time>
                      </div>
                      <div className="kf-ticket-row-side">
                        <TicketStatusBadge status={ticket.status} label={t.status[ticket.status]} />
                        <ChevronIcon width={16} height={16} aria-hidden="true" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
