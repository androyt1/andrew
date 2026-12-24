// POST /api/ask — optional AI reworder for Andrew's résumé assistant.
//
// 1. The same extractive RAG that runs in the browser (src/data/assistant.js)
//    decides whether the résumé can answer the question. Refused questions are
//    returned at once and are never sent to an LLM.
// 2. If GEMINI_API_KEY is set, a free Google Gemini model rewords the matched
//    CV text into a direct answer. The model sees only that CV text and the
//    question — no other résumé sections, no chat history.
// 3. The reworded answer must pass a grounding check (same numbers, same names
//    and tools, mostly words from the CV). If the check fails, the call times
//    out, or the key is missing, the verbatim CV answer is returned instead.

import { getAnswer, violatesEmployerGuard } from '../src/data/assistant.js';

const API = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const TIMEOUT_MS = 8000;
const MAX_QUESTION = 200;
const MAX_WORDS = 110;
const MAX_NOVEL_RATIO = 0.4;
const RATE_LIMIT = 20; // LLM calls per IP per minute (best effort)

const SYSTEM = [
  "You are the assistant on Andrew Aghoghovwia's portfolio site.",
  'Answer the question using ONLY the CV text given in the user message.',
  'Do not add any fact, number, name, date, company, tool or opinion that is not in the CV text.',
  'Do not guess. If the CV text cannot answer the question, reply with exactly NOT_IN_CV.',
  'You may reword the CV text into a short, direct answer (1-3 sentences, or the same bullets kept short).',
  'If the question is about education, list every qualification and certification in the CV text.',
  'If the CV text lists several projects or roles that answer the question, include all of them.',
  'Keep every fact the same, and keep dates, numbers and names exactly as they appear in the CV text.',
  'Do not write in the first person. Do not mention the CV or the source. Do not add extra context.',
  'Keep the answer under 90 words.',
].join(' ');

const SMALL = new Set(
  (
    'a an the and or but if then so of in on at to for with from by about into over under between after before during ' +
    'is are was were be been being am has have had do does did can could may might must will would should shall ' +
    'he his him she her it its they them their this that these those there here as also very just not no nor ' +
    'more most some any each both all such than too only own same like via per across within without including ' +
    'i me my we our you your who whom whose what which when where why how'
  ).split(' '),
);

const GENERIC = new Set(
  (
    'andrew aghoghovwia candidate professional background experience experienced expertise skilled proficient knowledge ' +
    'strong solid extensive proven hands hand track record deep good great excellent ability able work works worked ' +
    'working uses used using build builds built building deliver delivers delivered lead leads led create creates ' +
    'created design designs designed implement implements implemented develop develops developed engineer engineers ' +
    'engineered handle handles handled responsible role roles year years skill skills focus focused focuses specialises ' +
    'specializes career summary overview answer detail details key main core primary current currently present recent ' +
    'recently include includes including improve improved improves bring brings offer offers show shows make makes made'
  ).split(' '),
);

function base(w) {
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
}

const GENERIC_BASE = new Set([...GENERIC].map(base));

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function hasToken(hay, token) {
  return new RegExp(`(?:^|[^a-z0-9])${escapeRe(token)}(?![a-z0-9])`).test(hay);
}

function wordsOf(text) {
  return String(text || '').toLowerCase().match(/[a-z][a-z0-9.+#/-]*/g) || [];
}

// Names, acronyms and tech tokens in the reworded answer: capitalised words
// after the first word of a sentence, all-caps acronyms, inner capitals such
// as LangGraph, or anything with a digit or . + # / such as Next.js or D3.js.
function namedFacts(text) {
  const out = [];
  for (const seg of text.split(/[.!?;\n•]+/)) {
    const raw = seg.match(/[A-Za-z0-9][A-Za-z0-9.+#/_-]*/g) || [];
    raw.forEach((tok, i) => {
      const w = tok.replace(/[.,;:!?]+$/, '');
      if (!w) return;
      const first = i === 0;
      const symbolic = /[0-9.+#/]/.test(w);
      const innerCaps = /[a-z][A-Z]/.test(w);
      const acronym = /^[A-Z]{2,}$/.test(w);
      const capital = /^[A-Z]/.test(w) && !first;
      if (!symbolic && !innerCaps && !acronym && !capital) return;
      out.push(w.toLowerCase());
    });
  }
  return out;
}

/**
 * Returns null when the reworded answer stays grounded in the CV text,
 * or a short reason string when it does not.
 */
export function groundingIssue(answer, source) {
  const clean = String(answer || '')
    .replace(/[ \t]+/g, ' ')
    .trim();
  if (!clean) return 'empty';
  if (/NOT_IN_CV/i.test(clean)) return 'refusal';
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length > MAX_WORDS) return 'too long';
  const sourceWords = source.split(/\s+/).filter(Boolean).length;
  if (words.length > sourceWords + 25) return 'too long';

  // The same employer guard as the browser RAG: "worked at Google" is refused.
  if (violatesEmployerGuard(clean)) return 'employer';

  // Only the CV text can ground the answer; the question itself cannot.
  const hay = source.toLowerCase();

  // Every number in the answer must already be in the CV text.
  for (const rawNum of clean.match(/\d[\d,./]*/g) || []) {
    const num = rawNum.replace(/[.,/]+$/, '');
    if (num && !hay.includes(num)) return `number ${num}`;
  }

  // Every name, acronym and tech token must already be in the CV text.
  for (const tok of namedFacts(clean)) {
    if (tok.length < 2 || GENERIC_BASE.has(base(tok))) continue;
    if (!hasToken(hay, tok)) return `name ${tok}`;
  }

  // Most content words must come from the CV text; a few are allowed for
  // normal rephrasing (verbs, articles, linking words).
  const allowed = new Set();
  for (const w of wordsOf(hay)) {
    allowed.add(w);
    allowed.add(base(w));
  }
  let total = 0;
  let novel = 0;
  for (const w of wordsOf(clean)) {
    const w2 = w.replace(/[.,;:!?]+$/, '');
    if (w2.length < 3 || SMALL.has(w2)) continue;
    total += 1;
    const b = base(w2);
    if (allowed.has(w2) || allowed.has(b) || GENERIC.has(w2) || GENERIC_BASE.has(b)) continue;
    novel += 1;
  }
  if (total >= 8 && novel / total > MAX_NOVEL_RATIO) return 'novel words';
  return null;
}

async function reword(question, cvText) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return { text: null, status: 'no-key' };

  const prompt = `CV text:\n${cvText}\n\nQuestion: ${question}`;
  let res;
  try {
    res = await fetch(`${API}/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0, maxOutputTokens: 800 },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    return { text: null, status: err?.name === 'TimeoutError' ? 'timeout' : 'network-error' };
  }
  if (!res.ok) return { text: null, status: `http-${res.status}` };

  let data;
  try {
    data = await res.json();
  } catch {
    return { text: null, status: 'bad-response' };
  }
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts
    .filter((p) => p && !p.thought && typeof p.text === 'string')
    .map((p) => p.text)
    .join('')
    .trim();
  if (!text) {
    const blocked = data?.promptFeedback?.blockReason;
    return { text: null, status: blocked ? `blocked-${String(blocked).toLowerCase()}` : 'empty' };
  }
  if (groundingIssue(text, cvText)) return { text: null, status: 'unverified' };
  return { text, status: 'ok' };
}

const hits = new Map();

function limited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= RATE_LIMIT) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 400) {
    for (const [k, v] of hits) {
      if (!v.some((t) => now - t < 60000)) hits.delete(k);
    }
  }
  return false;
}

function clientIp(req) {
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST.' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string' || Buffer.isBuffer(body)) {
    try {
      body = JSON.parse(String(body));
    } catch {
      body = null;
    }
  }
  const question = typeof body?.question === 'string' ? body.question.trim().slice(0, MAX_QUESTION) : '';
  if (!question) {
    res.status(400).json({ error: 'Missing question.' });
    return;
  }

  // Step 1: the local RAG gate. Refusals and small talk never reach the LLM.
  const local = getAnswer(question);
  if (local.refused || !local.source || local.fixed) {
    res.status(200).json({ ...local, engine: 'cv', llm: 'skipped' });
    return;
  }
  if (limited(clientIp(req))) {
    res.status(200).json({ ...local, engine: 'cv', llm: 'rate-limited' });
    return;
  }

  // Step 2 and 3: reword from the matched CV text only; fall back to verbatim.
  // `llm` is a short status: ok, no-key, http-400, timeout, unverified, ...
  let result;
  try {
    result = await reword(question, local.text);
  } catch {
    result = { text: null, status: 'error' };
  }
  if (result.text) res.status(200).json({ text: result.text, source: local.source, engine: 'llm', llm: result.status });
  else res.status(200).json({ ...local, engine: 'cv', llm: result.status });
}
