import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowSquareOut, ChatCircleDots, LockSimple, PaperPlaneRight, Plus, X } from "@phosphor-icons/react";

const API = "https://ctwmc.shop/api/launcher_support.php";
const SITE = "https://ctwmc.shop";

type Ticket = {
  id: number;
  code: string;
  subject: string;
  category: string;
  status: "open" | "answered" | "closed";
  created_at: string;
  updated_at: string;
};

type TicketMessage = {
  id: number;
  role: "user" | "support";
  author: string;
  message: string;
  created_at: string;
};

const CATEGORIES = [
  "Лаунчер и сборка",
  "Аккаунт и вход",
  "Сервер и подключение",
  "Идеи и предложения",
  "Другое",
];

function statusLabel(status: Ticket["status"]): string {
  if (status === "answered") return "Есть ответ";
  if (status === "closed") return "Закрыт";
  return "Открыт";
}

function dateLabel(value: string): string {
  const date = new Date(value.replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" }) + " " + date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

function authHeaders(token: string, json = false): HeadersInit {
  return json
    ? { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }
    : { Authorization: `Bearer ${token}` };
}

export default function Support() {
  const token = localStorage.getItem("ctw_auth_token") || "";
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedId, setSelectedId] = useState<number>(0);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mode, setMode] = useState<"chat" | "new">("chat");
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const historyRef = useRef<HTMLDivElement>(null);

  const loadTickets = async () => {
    try {
      const res = await fetch(API, { headers: authHeaders(token), cache: "no-store" });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Ошибка поддержки");
      const next = (data.tickets || []) as Ticket[];
      setTickets(next);
      setError("");
      setSelectedId((current) => {
        if (current) return current;
        return next.length ? next[0].id : 0;
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Поддержка недоступна");
    } finally {
      setLoading(false);
    }
  };

  const loadThread = async (id: number) => {
    if (!id) { setTicket(null); setMessages([]); return; }
    try {
      const res = await fetch(`${API}?id=${id}`, { headers: authHeaders(token), cache: "no-store" });
      const data = await res.json();
      if (data.ok) {
        setTicket(data.ticket as Ticket);
        setMessages((data.messages || []) as TicketMessage[]);
      }
    } catch { /* повторим на следующем тике */ }
  };

  useEffect(() => {
    void loadTickets();
    const timer = window.setInterval(() => void loadTickets(), 6000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!selectedId || mode === "new") return;
    void loadThread(selectedId);
    const timer = window.setInterval(() => void loadThread(selectedId), 4000);
    return () => window.clearInterval(timer);
  }, [selectedId, mode]);

  useEffect(() => {
    const el = historyRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length, selectedId]);

  const createTicket = async (event: FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setSendError("");
    setSending(true);
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: authHeaders(token, true),
        body: JSON.stringify({ action: "create", subject, category, message }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Не удалось создать тикет");
      setSubject(""); setMessage(""); setCategory(CATEGORIES[0]);
      setMode("chat");
      setSelectedId((data.ticket_id as number) || 0);
      await loadTickets();
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Ошибка отправки");
    } finally {
      setSending(false);
    }
  };

  const sendReply = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedId || !message.trim() || sending) return;
    setSending(true);
    setSendError("");
    try {
      const res = await fetch(API, {
        method: "POST",
        headers: authHeaders(token, true),
        body: JSON.stringify({ action: "reply", ticket_id: selectedId, message }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || "Не удалось отправить сообщение");
      setMessage("");
      await loadThread(selectedId);
      await loadTickets();
    } catch (e) {
      setSendError(e instanceof Error ? e.message : "Ошибка отправки");
    } finally {
      setSending(false);
    }
  };

  const closeTicket = async () => {
    if (!selectedId || !window.confirm("Закрыть тикет? Ответить после закрытия будет нельзя.")) return;
    try {
      await fetch(API, {
        method: "POST",
        headers: authHeaders(token, true),
        body: JSON.stringify({ action: "close", ticket_id: selectedId }),
      });
      await loadThread(selectedId);
      await loadTickets();
    } catch { /* ignore */ }
  };

  return (
    <main className="launcher-page launcher-page--support">
      <div className="launcher-extra-head">
        <div>
          <p className="launcher-extra-eyebrow">CTW · ПОДДЕРЖКА</p>
          <h1 className="launcher-title">Чат с поддержкой</h1>
          <p className="launcher-extra-lead">Общий чат с сайтом: ответы команды приходят сюда и на почту. Вложения и скриншоты удобнее отправлять в тикете на сайте.</p>
        </div>
        <button type="button" className="launcher-extra-link-btn" onClick={() => window.launcherAPI?.openExternal?.(`${SITE}/support.php`)}>
          Открыть на сайте <ArrowSquareOut size={13} aria-hidden="true" />
        </button>
      </div>

      {error && <div className="launcher-extra-state launcher-extra-state--error"><span>{error}</span></div>}

      <div className="launcher-support-layout">
        <aside className="launcher-support-side">
          <button type="button" className="launcher-support-new" onClick={() => { setMode("new"); setSelectedId(0); setSendError(""); }}>
            <Plus size={15} aria-hidden="true" /> Новое обращение
          </button>
          {loading ? <div className="launcher-support-empty">Загружаем обращения…</div> : tickets.length === 0 ? (
            <div className="launcher-support-empty"><ChatCircleDots size={22} aria-hidden="true" />Тикетов пока нет</div>
          ) : tickets.map((t) => (
            <button key={t.id} type="button" className={`launcher-support-ticket${selectedId === t.id && mode === "chat" ? " is-active" : ""}`} onClick={() => { setMode("chat"); setSelectedId(t.id); setSendError(""); }}>
              <span className="launcher-support-ticket-top"><code>#{t.code}</code><em className={`launcher-support-status launcher-support-status--${t.status}`}>{statusLabel(t.status)}</em></span>
              <strong>{t.subject}</strong>
              <small>{t.category} · {dateLabel(t.updated_at)}</small>
            </button>
          ))}
        </aside>

        <section className="launcher-support-panel">
          {mode === "new" ? (
            <form className="launcher-support-form" onSubmit={createTicket}>
              <div className="launcher-support-panel-head"><div><span className="launcher-extra-eyebrow">НОВОЕ ОБРАЩЕНИЕ</span><h2>Открыть тикет</h2></div><button type="button" className="launcher-support-close" onClick={() => setMode("chat")} aria-label="Закрыть"><X size={15} /></button></div>
              <label><span>Отдел</span><select value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
              <label><span>Тема</span><input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={190} required placeholder="Коротко: что случилось?" /></label>
              <label><span>Описание</span><textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={7} maxLength={4000} required placeholder="Опиши проблему. Ссылки и код можно вставить прямо в текст…" /></label>
              {sendError && <div className="launcher-support-error">{sendError}</div>}
              <button type="submit" className="launcher-support-send" disabled={sending}>{sending ? "Отправляем…" : "Отправить в поддержку"}<PaperPlaneRight size={15} aria-hidden="true" /></button>
            </form>
          ) : !ticket ? (
            <div className="launcher-support-welcome"><ChatCircleDots size={34} aria-hidden="true" /><h2>Чем помочь?</h2><p>Выбери обращение слева или начни новый тикет. Мы ответим здесь и на почту, привязанную к аккаунту.</p><button type="button" className="launcher-extra-link-btn launcher-extra-link-btn--primary" onClick={() => setMode("new")}><Plus size={14} /> Новое обращение</button></div>
          ) : (
            <>
              <div className="launcher-support-panel-head">
                <div><code className="launcher-support-code">#{ticket.code}</code><h2>{ticket.subject}</h2><small>{ticket.category} · {statusLabel(ticket.status)}</small></div>
                {ticket.status !== "closed" && <button type="button" className="launcher-extra-link-btn" onClick={closeTicket}><LockSimple size={13} aria-hidden="true" /> Закрыть</button>}
              </div>
              <div className="launcher-support-history" ref={historyRef}>
                {messages.map((m) => (
                  <article key={m.id} className={`launcher-support-message${m.role === "support" ? " is-support" : ""}`}>
                    <div className="launcher-support-message-meta"><strong>{m.role === "support" ? "Поддержка CTW" : m.author}</strong><time>{dateLabel(m.created_at)}</time></div>
                    <p>{m.message}</p>
                  </article>
                ))}
              </div>
              {ticket.status === "closed" ? (
                <div className="launcher-support-closed"><LockSimple size={14} aria-hidden="true" /> Тикет закрыт. Создай новое обращение, если вопрос остался.</div>
              ) : (
                <form className="launcher-support-compose" onSubmit={sendReply}>
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} maxLength={4000} required placeholder="Написать сообщение…" onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); (e.currentTarget.form as HTMLFormElement | null)?.requestSubmit(); } }} />
                  {sendError && <div className="launcher-support-error">{sendError}</div>}
                  <div className="launcher-support-compose-foot"><span>Enter — отправить · Shift+Enter — новая строка</span><button type="submit" className="launcher-support-send" disabled={sending || !message.trim()}>{sending ? "…" : "Отправить"}<PaperPlaneRight size={15} aria-hidden="true" /></button></div>
                </form>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
