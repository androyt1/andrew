import { useEffect, useRef, useState } from 'react';
import { getAnswer, GREETING } from '../data/assistant';
import { isLow, reducedMotion } from './device';

let msgId = 0;

// GitHub Pages only serves static files, so skip the extra request there.
const staticMirror = typeof window !== 'undefined' && /(^|\.)github\.io$/i.test(window.location.hostname);

/**
 * Ask the optional serverless function (Vercel) for an AI-reworded answer.
 * Returns null on static hosting, a missing key, a timeout or any error, so the
 * panel falls back to the verbatim résumé answer computed in the browser.
 */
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
 * Chat state and behaviour for the Ask AI panel: messages, streaming, the
 * optional server call, voice input, read-aloud, focus handling and the
 * mobile scroll lock. AskAI.jsx only draws the UI.
 */
export default function useAskAI() {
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

  // Stop any speech or timers when the hook goes away.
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

    // Refusals, small talk and fixed answers (CV link, availability) stay in
    // the browser; they are never sent to a server.
    if (local.refused || !local.source || local.fixed) {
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

  return {
    open,
    setOpen,
    messages,
    input,
    setInput,
    busy,
    speak,
    setSpeak,
    listening,
    fabRef,
    inputRef,
    listRef,
    speechOK,
    micOK,
    ask,
    toggleMic,
    close,
    last,
    finalAnswer,
    showChips,
  };
}
