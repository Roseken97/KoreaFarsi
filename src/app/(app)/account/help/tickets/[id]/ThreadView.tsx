"use client";

import { useState, type FormEvent } from "react";
import { SendIcon } from "@/components/icons";
import { Notice } from "@/components/ui/Notice";
import { replyToTicket } from "@/lib/tickets/actions";
import type { SupportTicket, TicketMessage } from "@/lib/tickets/types";
import { useI18n } from "@/lib/i18n/client";
import { SupportAvatar, TicketStatusBadge, ticketDate } from "../TicketDesign";

export function ThreadView({ ticket, messages }: { ticket: SupportTicket; messages: TicketMessage[] }) {
  const { m, locale } = useI18n();
  const t = m.account.helpPage.tickets;
  const fa = locale === "fa";
  const [items, setItems] = useState(messages);
  const [status, setStatus] = useState(ticket.status);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const body = reply.trim();
    if (!body || sending) return;
    setSending(true);
    setError(false);
    try {
      const result = await replyToTicket(ticket.id, body);
      if (!result.ok) return setError(true);
      setItems((prev) => [...prev, { id: crypto.randomUUID(), ticket_id: ticket.id, sender: "user", body, created_at: new Date().toISOString() }]);
      setStatus("open");
      setReply("");
    } catch {
      setError(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="kf-ticket-thread">
      <div className="kf-ticket-thread-header">
        <SupportAvatar />
        <div className="kf-ticket-thread-identity"><strong>{t.support}</strong><span>{t.categories[ticket.category]}</span></div>
        <TicketStatusBadge status={status} label={t.status[status]} />
      </div>
      <div className="kf-ticket-messages" role="log" aria-label={fa ? "مکالمهٔ پشتیبانی" : "Support conversation"} aria-live="polite">
        {items.map((msg, index) => (
          <div key={msg.id} className="kf-ticket-message" data-sender={msg.sender}>
            {msg.sender === "admin" && (index === 0 || items[index - 1].sender !== "admin") && <span className="kf-ticket-message-from">{t.support}</span>}
            <div className="kf-ticket-bubble">
              <p dir="auto">{msg.body}</p>
              <time dateTime={msg.created_at}>{ticketDate(msg.created_at, locale, true)}</time>
            </div>
          </div>
        ))}
      </div>
      <div className="kf-ticket-composer-wrap">
        {error && <Notice tone="error">{t.error}</Notice>}
        <form onSubmit={onSubmit} className="kf-ticket-composer">
          <textarea
            rows={1}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder={t.replyPlaceholder}
            aria-label={t.replyPlaceholder}
            dir="auto"
          />
          <button className="kf-ticket-send" type="submit" disabled={sending || !reply.trim()} aria-busy={sending} aria-label={t.send}><SendIcon width={21} height={21} aria-hidden="true" /></button>
        </form>
      </div>
    </div>
  );
}
