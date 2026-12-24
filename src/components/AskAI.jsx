import { AnimatePresence, motion } from 'framer-motion';
import { SUGGESTIONS } from '../data/assistant';
import { reducedMotion } from '../lib/device';
import useAskAI from '../lib/useAskAI';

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
 * "Ask my AI" panel. The browser RAG decides whether the résumé can answer
 * the question and refuses anything it cannot ground. On Vercel, a grounded
 * answer may be reworded by a free LLM and checked against the CV text; on
 * static hosting, or if that call fails, the verbatim CV answer is shown.
 * Optional voice input and read-aloud use the browser's built-in speech APIs
 * when they are available. State and behaviour live in useAskAI.
 */
export default function AskAI() {
  const {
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
  } = useAskAI();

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
