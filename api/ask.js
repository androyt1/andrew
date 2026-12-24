// POST /api/ask — optional AI reworder for Andrew's résumé assistant.
//
// 1. The same extractive RAG that runs in the browser (src/data/assistant.js)
//    decides whether the résumé can answer the question. Refused questions are
//    returned at once and are never sent to an LLM.
// 2. If GEMINI_API_KEY is set, a free Google Gemini model rewords the matched
//    CV text into a direct answer. The model sees only that CV text and the
//    question — no other résumé sections, no chat history.
// 3. The reworded answer must pass a grounding check (src/data/grounding.js:
//    same numbers, same names and tools, mostly words from the CV). If the
//    check fails, the call times out, or the key is missing, the verbatim CV
//    answer is returned instead.
//
// Browsers may only call it from the live site or the deployment's own host
// (an Origin header, when present, must match). Set ASK_DEBUG=1 to include the
// `llm` status field in responses for troubleshooting.

import { getAnswer } from '../src/data/assistant.js';
import { groundingIssue } from '../src/data/grounding.js';

const API = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const TIMEOUT_MS = 8000;
const MAX_QUESTION = 200;
const RATE_LIMIT = 20; // LLM calls per IP per minute (best effort, per server instance)
const DEBUG = process.env.ASK_DEBUG === '1' || process.env.ASK_DEBUG === 'true';
const SITE_HOSTS = new Set(['andrew-dusky.vercel.app']);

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

// Browsers send Origin. Allow the live site and the host that served the
// request (production or a preview deployment). Requests without an Origin
// header (curl, server-to-server) pass; other sites get 403.
function originAllowed(req) {
  const origin = req.headers?.origin;
  if (!origin) return true;
  try {
    const host = new URL(origin).host.toLowerCase();
    const own = String(req.headers['x-forwarded-host'] || req.headers.host || '').toLowerCase();
    return host === own || SITE_HOSTS.has(host);
  } catch {
    return false;
  }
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

// `llm` is a short status (ok, no-key, http-400, timeout, unverified, ...).
// Only shown when ASK_DEBUG is on.
function body(payload, llm) {
  return DEBUG ? { ...payload, llm } : payload;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST.' });
    return;
  }
  if (!originAllowed(req)) {
    res.status(403).json({ error: 'Origin not allowed.' });
    return;
  }

  let data = req.body;
  if (typeof data === 'string' || Buffer.isBuffer(data)) {
    try {
      data = JSON.parse(String(data));
    } catch {
      data = null;
    }
  }
  const question = typeof data?.question === 'string' ? data.question.trim().slice(0, MAX_QUESTION) : '';
  if (!question) {
    res.status(400).json({ error: 'Missing question.' });
    return;
  }

  // Step 1: the local RAG gate. Refusals and small talk never reach the LLM.
  const local = getAnswer(question);
  if (local.refused || !local.source || local.fixed) {
    res.status(200).json(body({ ...local, engine: 'cv' }, 'skipped'));
    return;
  }
  if (limited(clientIp(req))) {
    res.status(200).json(body({ ...local, engine: 'cv' }, 'rate-limited'));
    return;
  }

  // Step 2 and 3: reword from the matched CV text only; fall back to verbatim.
  let result;
  try {
    result = await reword(question, local.text);
  } catch {
    result = { text: null, status: 'error' };
  }
  if (result.text) res.status(200).json(body({ text: result.text, source: local.source, engine: 'llm' }, result.status));
  else res.status(200).json(body({ ...local, engine: 'cv' }, result.status));
}
