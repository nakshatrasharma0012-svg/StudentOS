import { useState } from 'react';
import { api } from './client';
import { Bot, Send, X, Sparkles, LoaderCircle } from 'lucide-react';

type Message = { role: 'user' | 'assistant'; text: string };

export default function StudyBuddy({ page, studentName, subjects, pendingAssignments }: {
  page: string;
  studentName: string;
  subjects: string[];
  pendingAssignments: number;
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', text: 'Hey! I’m Study Buddy 🤖 Ask me about a topic, a study plan, an assignment, or how to use any StudentOS page.' }
  ]);

  const send = async (suggestion?: string) => {
    const message = (suggestion ?? input).trim();
    if (!message || busy) return;
    setMessages(old => [...old, { role: 'user', text: message }]);
    setInput('');
    setBusy(true);
    try {
      const response = await api.post('/api/study-assistant', {
        message,
        context: {
          currentPage: page,
          studentName,
          subjects: subjects.slice(0, 12),
          pendingAssignments
        }
      });
      setMessages(old => [...old, { role: 'assistant', text: response.data?.reply || 'I could not prepare an answer. Please try again.' }]);
    } catch (err) {
      setMessages(old => [...old, { role: 'assistant', text: err instanceof Error ? err.message : 'Study Buddy is unavailable right now.' }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="study-buddy">
      {open && (
        <section className="buddy-panel" aria-label="Study Buddy assistant">
          <header className="buddy-header">
            <div className="buddy-robot"><Bot size={20} /></div>
            <div><b>Study Buddy</b><small>Your StudentOS helper</small></div>
            <button className="buddy-close" onClick={() => setOpen(false)} aria-label="Close assistant"><X size={18} /></button>
          </header>
          <div className="buddy-intro"><Sparkles size={14} /> Ask me about studies or using this app</div>
          <div className="buddy-messages" aria-live="polite">
            {messages.map((item, index) => <div key={index} className={'buddy-message ' + item.role}>{item.text}</div>)}
            {busy && <div className="buddy-message assistant buddy-thinking"><LoaderCircle size={15} /> Thinking…</div>}
          </div>
          {messages.length === 1 && (
            <div className="buddy-suggestions">
              <button onClick={() => send('Explain a difficult topic to me in simple steps.')}>Explain a topic</button>
              <button onClick={() => send('Help me make a realistic study plan for today.')}>Make a study plan</button>
              <button onClick={() => send('Show me how to use the current StudentOS page.')}>How do I use this page?</button>
            </div>
          )}
          <form className="buddy-compose" onSubmit={e => { e.preventDefault(); void send(); }}>
            <input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask your study question…" maxLength={2000} />
            <button type="submit" disabled={busy || !input.trim()} aria-label="Send message"><Send size={17} /></button>
          </form>
          <small className="buddy-disclaimer">AI can make mistakes. Verify important academic information.</small>
        </section>
      )}
      <button className={'buddy-launcher ' + (open ? 'is-open' : '')} onClick={() => setOpen(value => !value)} aria-label={open ? 'Close Study Buddy' : 'Open Study Buddy'} title="Chat with Study Buddy">
        {open ? <X size={23} /> : <><Bot size={24} /><span className="buddy-spark">✦</span></>}
      </button>
    </div>
  );
}