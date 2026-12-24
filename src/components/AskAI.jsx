import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getAnswer, GREETING, SUGGESTIONS } from '../data/assistant';
import { isLow, reducedMotion } from '../lib/device';

let msgId = 0;

const ChatIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 8.9 8.9 0 0 1-3.8-.8L3 20l1.1-4.9a8.1 8.1 0 0 1-.9-3.6 8.4 8.4 0 0 1 8.5-8.3A8.4 8.4 0 0 1 21 11.5Z" />
  </svg>
);

const SpeakerIcon = ({ on }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M11 5 6.5 9H3v6h3.5L11 19V5Z" />
    {on ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" /> : <path d="m16 9 5 6M21 9l-5 6" />}
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

const MicIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);

const SendIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 19V5M6 11l6-6 6 6" />
  </svg>
);

/**
 * Ask the optional serverless function (Vercel) for an AI-reworded answer.
 * Returns null on static hosting, a missing key, a timeout or any error, so the
 * panel falls back to the verbatim résumé answer computed in the browser.
 */
// GitHub Pages only serves static files, so skip the extra request there.
const staticMirror = typeof window !== 'undefined' && /(^|\.)github\.io$/i.test(window.location.hostname);

async function askServer(question) {
  if (staticMirror) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8500);
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}api/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data && typeof data.text === 'string' && data.text.trim() ? data : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * "Ask my AI" panel. The browser RAG decides whether the résumé can answer
 * the question and refuses anything it cannot ground. On Vercel, a grounded
 * answer may be reworded by a free LLM and checked against the CV text; on
 * static hosting, or if that call fails, the verbatim CV answer is shown.
 * Optional voice input and read-aloud use the browser's built-in speech APIs
 * when they are available.
 */
export default function AskAI() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ id: ++msgId, role: 'ai', text: GREETING }]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [speak, setSpeak] = useState(false);
  const [listening, setListening] = useState(false);

  const fabRef = useRef(null);
  const wantFocusRef = useRef(false);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const streamRef = useRef(null);
  const recRef = useRef(null);
  const speakRef = useRef(false);
  const openRef = useRef(false);
  openRef.current = open;

  const speechOK = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const micOK =
    typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    speakRef.current = speak;
    if (!speak && speechOK) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* ignore */
      }
    }
  }, [speak, speechOK]);

  // Stop any speech or timers when the component goes away.
  useEffect(
    () => () => {
      clearInterval(streamRef.current);
      if (speechOK) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          /* ignore */
        }
      }
    },
    [speechOK],
  );

  // Open behaviour: focus input, Escape to close, lock mobile scroll behind the sheet.
  useEffect(() => {
    if (!open) return undefined;
    const mq = window.matchMedia('(max-width: 640px)');
    const lock = () => {
      if (mq.matches) document.body.classList.add('is-locked');
      else document.body.classList.remove('is-locked');
    };
    lock();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        wantFocusRef.current = true;
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    mq.addEventListener('change', lock);
    const t = setTimeout(() => inputRef.current?.focus(), 320);

    return () => {
      clearTimeout(t);
      document.body.classList.remove('is-locked');
      window.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', lock);
    };
  }, [open]);

  // Keep the newest message in view while text streams in.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, open]);

  // Once the panel has closed, hand focus back to the button that opened it.
  useEffect(() => {
    if (!open && wantFocusRef.current) {
      wantFocusRef.current = false;
      fabRef.current?.focus();
    }
  }, [open]);

  const stopSpeaking = () => {
    if (!speechOK) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
  };

  const say = (text) => {
    if (!speechOK) return;
    try {
      stopSpeaking();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 1;
      u.pitch = 1;
      window.speechSynthesis.speak(u);
    } catch {
      /* ignore */
    }
  };

  const streamAnswer = (id, full, engine = 'cv') => {
    clearInterval(streamRef.current);
    const finish = () => {
      setBusy(false);
      if (speakRef.current && openRef.current) say(full);
    };
    const paint = (text) =>
      setMessages((list) => list.map((m) => (m.id === id ? { ...m, text, engine } : m)));
    if (isLow || reducedMotion) {
      paint(full);
      finish();
      return;
    }
    let shown = 0;
    const step = Math.max(3, Math.ceil(full.length / 70));
    streamRef.current = setInterval(() => {
      shown = Math.min(full.length, shown + step);
      paint(full.slice(0, shown));
      if (shown >= full.length) {
        clearInterval(streamRef.current);
        finish();
      }
    }, 26);
  };

  const ask = async (raw) => {
    const q = raw.trim().slice(0, 200);
    if (!q || busy) return;
    stopSpeaking();
    const local = getAnswer(q);
    const aiId = ++msgId;
    setMessages((list) => [
      ...list,
      { id: ++msgId, role: 'user', text: q },
      { id: aiId, role: 'ai', text: '', source: local.source },
    ]);
    setInput('');
    setBusy(true);

    // Refusals and small talk are final in the browser; never sent to a server.
    if (local.refused || !local.source) {
      streamAnswer(aiId, local.text, 'cv');
      return;
    }

    const remote = await askServer(q);
    if (remote) {
      if (remote.source && remote.source !== local.source) {
        const source = remote.source;
        setMessages((list) => list.map((m) => (m.id === aiId ? { ...m, source } : m)));
      }
      streamAnswer(aiId, remote.text, remote.engine === 'llm' ? 'llm' : 'cv');
    } else {
      streamAnswer(aiId, local.text, 'cv');
    }
  };

  const toggleMic = () => {
    if (!micOK || busy) return;
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    try {
      const rec = new Rec();
      rec.lang = 'en-GB';
      rec.interimResults = false;
      rec.continuous = false;
      rec.onresult = (e) => {
        const text = e.results?.[0]?.[0]?.transcript || '';
        if (text) ask(text);
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      recRef.current = rec;
      setListening(true);
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const close = () => {
    wantFocusRef.current = true;
    setOpen(false);
    setListening(false);
    recRef.current?.stop?.();
    stopSpeaking();
  };

  const last = messages[messages.length - 1];
  const finalAnswer = !busy && last?.role === 'ai' && last.text !== GREETING ? last.text : '';
  const showChips = messages.length === 1;

  return (
    <>
      {!open && (
        <button
          ref={fabRef}
          type="button"
          className="ai-fab"
          onClick={() => setOpen(true)}
          aria-label="Ask my AI — Andrew's assistant"
          aria-haspopup="dialog"
          data-hover
        >
          <span className="dot" aria-hidden="true" />
          <ChatIcon />
          Ask my AI
        </button>
      )}

      <AnimatePresence>
        {open && (
          <motion.section
            id="ai-panel"
            className="ai-panel"
            role="dialog"
            aria-modal="false"
            aria-label="Andrew's AI assistant"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.32, ease: [0.16, 1, 0.3, 1] }}
          >
            <header className="ai-head">
              <div className="ai-id">
                <img
                  className="ai-avatar"
                  src={`${import.meta.env.BASE_URL}images/andrew.jpg`}
                  alt=""
                  width="34"
                  height="34"
                  draggable="false"
                />
                <div>
                  <strong className="ai-title">Andrew’s AI</strong>
                  <span className="ai-sub mono">Answers only from his résumé</span>
                </div>
              </div>
              <div className="ai-head-actions">
                {speechOK && (
                  <button
                    type="button"
                    className={`ai-icon ${speak ? 'is-on' : ''}`}
                    onClick={() => setSpeak((v) => !v)}
                    aria-pressed={speak}
                    aria-label={speak ? 'Turn read-aloud off' : 'Read answers aloud'}
                    title={speak ? 'Read-aloud on' : 'Read aloud'}
                  >
                    <SpeakerIcon on={speak} />
                  </button>
                )}
                <button type="button" className="ai-icon" onClick={close} aria-label="Close assistant" title="Close">
                  <CloseIcon />
                </button>
              </div>
            </header>

            <div className="ai-msgs" ref={listRef} role="log" aria-label="Conversation">
              {messages.map((m) => (
                <div key={m.id} className={`ai-msg ${m.role === 'user' ? 'is-user' : 'is-ai'}`}>
                  {m.text}
                  {busy && m.id === last?.id && <span className="ai-caret" aria-hidden="true" />}
                  {m.role === 'ai' && m.source && !(busy && m.id === last?.id) && (
                    <span className="ai-src mono">
                      {m.source}
                      {m.engine === 'llm' ? ' · reworded by AI' : ''}
                    </span>
                  )}
                </div>
              ))}

              {showChips && (
                <div className="ai-chips">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" className="ai-chip" onClick={() => ask(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="sr-only" aria-live="polite">
              {finalAnswer}
            </div>

            <form
              className="ai-form"
              onSubmit={(e) => {
                e.preventDefault();
                ask(input);
              }}
            >
              <input
                ref={inputRef}
                className="ai-input"
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about Andrew…"
                aria-label="Ask a question about Andrew"
                autoComplete="off"
                maxLength={200}
              />
              {micOK && (
                <button
                  type="button"
                  className={`ai-icon ai-mic ${listening ? 'is-on' : ''}`}
                  onClick={toggleMic}
                  aria-pressed={listening}
                  aria-label={listening ? 'Stop listening' : 'Ask by voice'}
                  title="Ask by voice"
                >
                  <MicIcon />
                </button>
              )}
              <button
                type="submit"
                className="ai-send"
                aria-label="Send question"
                disabled={busy || !input.trim()}
              >
                <SendIcon />
              </button>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
