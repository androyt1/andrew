// Extractive RAG over Andrew's résumé.
//
// 1. Retrieve: BM25-style keyword search over chunks built from resume.js.
// 2. Generate: the answer is the matched résumé text, word for word, plus its
//    source label. No model writes new sentences.
// 3. Refuse: if the question mentions anything that is not in the résumé, or
//    the match is weak, the assistant says the answer is not in the CV.
//
// Runs fully in the browser. No network calls, no API key, no guessing.
// On Vercel, /api/ask may ask a free LLM to reword a verified answer. The model
// sees only the matched CV text, and the server checks the reworded text
// against it before it is shown; otherwise this verbatim answer is used.

import { profile, stats, experience, projects, skillGroups, education } from './resume.js';

export const GREETING =
  "Hi — I'm Andrew's résumé assistant. I only answer from his CV and I show the source. If it's not in the resume, I won't guess.";

export const SUGGESTIONS = [
  "What's Andrew's experience with RAG and agents?",
  "What's his frontend stack?",
  'Tell me about his time at HSBC.',
  'What projects has he built?',
  'What is his education?',
  'Can I download his CV?',
];

export const NO_ANSWER =
  "That is not in Andrew's résumé, so I won't guess. Try asking about his experience, projects, skills, education or contact details — or email androyt1@gmail.com.";

export const SOURCE_NOTE = 'Answers are quoted word for word from the résumé.';

// ---------- text helpers ----------

const CONTRACTIONS = [
  [/\b(what|who|where|when|why|how|that|there|it|he|she|here)'s\b/g, '$1 is'],
  [/\bi'm\b/g, 'i am'],
  [/\b(you|we|they)'re\b/g, '$1 are'],
  [/\b(you|we|they|i)'ve\b/g, '$1 have'],
  [/\bdon't\b/g, 'do not'],
  [/\bdoesn't\b/g, 'does not'],
  [/\bdidn't\b/g, 'did not'],
  [/\bisn't\b/g, 'is not'],
  [/\baren't\b/g, 'are not'],
  [/\bwasn't\b/g, 'was not'],
  [/\bweren't\b/g, 'were not'],
  [/\bcan't\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bcouldn't\b/g, 'could not'],
  [/\bwon't\b/g, 'will not'],
  [/\bwouldn't\b/g, 'would not'],
  [/\bshouldn't\b/g, 'should not'],
  [/\bhasn't\b/g, 'has not'],
  [/\bhaven't\b/g, 'have not'],
  [/\bhadn't\b/g, 'had not'],
];

function normalize(text) {
  let s = String(text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"');
  for (const [re, rep] of CONTRACTIONS) s = s.replace(re, rep);
  s = s.replace(/([a-z])'s\b/g, '$1').replace(/'/g, '');
  s = s.replace(/[^a-z0-9.+#]+/g, ' ');
  return s.replace(/\s+/g, ' ').trim();
}

function stem(w) {
  if (w.includes('.')) return w;
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) return w.slice(0, -1);
  return w;
}

function tokensOf(text, doStem = true) {
  return normalize(text)
    .split(' ')
    .map((t) => t.replace(/^\.+|\.+$/g, ''))
    .filter((t) => t.length > 1 || /\d/.test(t))
    .map((t) => (doStem ? stem(t) : t));
}

// Question filler words: ignored, they do not need grounding in the CV.
const STOP = new Set(
  `a an the and or but if then else so than too very just also only own same such as
  of in on at to for with from by about into onto over under between after before during
  again once here there all any both each few more most other some no nor not
  what which who whom whose when where why how
  is are was were am be been being do does did done doing
  has have had having can could would should will shall may might must
  i me my mine myself we our ours you your yours yourself yourselves
  he him his himself she her hers they them their theirs it its this that these those
  please tell show give list describe explain name many much long often
  andrew aghoghovwia andy mr mrs ms dr guy person
  main primary key core top current currently present now today recent recently latest
  know knows knew known use uses used using get got gets getting go goes went gone going
  attend attended graduate graduated hold holds held earn earned like likes want wants
  need needs look looking find talk talking say says said about time
  good great strong skilled proficient proficiency experienced expert familiar familiarity
  comfortable capable competent solid excellent decent fine okay awesome amazing talented able versed well`
    .split(/\s+/)
    .filter(Boolean),
);

// Query synonyms -> words that exist in the résumé chunks.
const ALIASES = {
  live: ['location'],
  based: ['location'],
  located: ['location'],
  reside: ['location'],
  residing: ['location'],
  work: ['experience'],
  worked: ['experience'],
  working: ['experience'],
  career: ['experience'],
  history: ['experience'],
  role: ['experience'],
  position: ['experience'],
  job: ['experience'],
  employment: ['experience'],
  employer: ['experience'],
  company: ['experience'],
  timeline: ['experience'],
  workplace: ['experience'],
  background: ['profile'],
  summary: ['profile'],
  bio: ['profile'],
  overview: ['profile'],
  introduce: ['profile'],
  introduction: ['profile'],
  yourself: ['profile'],
  stack: ['skill'],
  tech: ['skill'],
  technology: ['skill'],
  tool: ['skill'],
  toolkit: ['skill'],
  expertise: ['skill'],
  degree: ['education'],
  university: ['education'],
  college: ['education'],
  study: ['education'],
  school: ['education'],
  qualification: ['education'],
  certified: ['certification'],
  certificate: ['certification'],
  mail: ['email'],
  number: ['phone'],
  call: ['phone'],
  mobile: ['phone'],
  telephone: ['phone'],
  reach: ['contact'],
  touch: ['contact'],
  built: ['project'],
  build: ['project'],
  building: ['project'],
  product: ['project'],
  app: ['project'],
  application: ['project'],
  portfolio: ['project'],
  shipped: ['project'],
  agent: ['agent', 'agentic'],
  agentic: ['agent', 'agentic'],
  nextjs: ['next.js'],
  next: ['next.js'],
  js: ['next.js'],
  node: ['node.js'],
  ts: ['typescript'],
  reactjs: ['react'],
  tailwindcss: ['tailwind'],
  ecommerce: ['commerce'],
};

function queryTokens(question) {
  // "worked with React" / "experience with RAG" ask about the skill, not the job history.
  const cleaned = normalize(question)
    .replace(/\b(work|works|worked|working)\s+with\b/g, ' ')
    .replace(/\bexperience\s+(with|in|of)\b/g, ' ');
  const out = new Set();
  for (const raw of tokensOf(cleaned, false)) {
    if (STOP.has(raw)) continue;
    const st = stem(raw);
    const alias = ALIASES[st];
    if (alias) alias.forEach((t) => out.add(t));
    else out.add(st);
  }
  return [...out];
}

// ---------- corpus (built from resume.js only) ----------

const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

function buildChunks() {
  const out = [];
  const add = (c) => out.push(c);

  add({
    id: 'identity',
    source: 'CV · Profile',
    text: `${profile.firstName} ${profile.lastName} — ${profile.role}. Based in ${profile.location}.`,
  });

  add({ id: 'summary', source: 'CV · Profile', text: profile.summary, tags: ['profile'] });

  for (const s of stats) {
    add({ id: `stat-${out.length}`, source: 'CV · Highlights', text: `${s.value} ${lowerFirst(s.label)}.` });
  }

  add({
    id: 'timeline',
    source: 'CV · Experience',
    text:
      'Experience: ' +
      experience.map((e) => `${e.company} — ${e.role} (${e.period})${e.location ? `, ${e.location}` : ''}`).join('; ') +
      '.',
  });

  experience.forEach((e, i) => {
    const header = `${e.company} — ${e.role} (${e.period})${e.location ? `, ${e.location}` : ''}.`;
    add({
      id: `role-${i}`,
      source: `CV · Experience · ${e.company}`,
      roleHeader: header,
      context: e.context || '',
      bullets: e.bullets,
      employer: tokensOf(e.company),
      text: `${header}${e.context ? `\n${e.context}` : ''}\n${e.bullets.map((b) => `• ${b}`).join('\n')}`,
    });
  });

  add({
    id: 'projects-overview',
    source: 'CV · Projects',
    text:
      'Selected projects:\n' +
      projects.map((p) => `• ${p.title} (${p.year}) — ${p.tagline}`).join('\n'),
  });

  for (const p of projects) {
    add({
      id: `project-${p.variant}`,
      source: 'CV · Projects',
      tags: ['project'],
      titleTokens: tokensOf(p.title, false),
      text: `${p.title} (${p.year}) — ${p.tagline}: ${p.description} Stack: ${p.stack.join(', ')}.`,
    });
  }

  add({
    id: 'skills',
    source: 'CV · Skills',
    text: 'Skills & stack:\n' + skillGroups.map((g) => `• ${g.title}: ${[...g.core, ...g.also].join(', ')}`).join('\n'),
  });

  add({
    id: 'edu-degree',
    source: 'CV · Education',
    tags: ['education'],
    merge: true,
    text: `${education[0].title} — ${education[0].place}.`,
  });
  add({
    id: 'edu-cert',
    source: 'CV · Education',
    tags: ['education', 'certification'],
    merge: true,
    text: `${education[1].title} — ${education[1].place}.`,
  });

  add({
    id: 'contact',
    source: 'CV · Contact',
    tags: ['contact'],
    text: `Contact: ${profile.email} · ${profile.phone} · ${profile.socials
      .map((s) => s.url.replace(/^https?:\/\/(www\.)?/, ''))
      .join(' · ')} · ${profile.location}.`,
  });
  add({ id: 'email', key: 'email', source: 'CV · Contact', text: `Email: ${profile.email}` });
  add({ id: 'phone', key: 'phone', source: 'CV · Contact', text: `Phone: ${profile.phone}` });
  add({ id: 'location', key: 'location', source: 'CV · Contact', text: `Location: ${profile.location}` });
  add({ id: 'website', key: 'website', source: 'CV · Contact', text: `Website: ${profile.website}` });
  add({
    id: 'linkedin',
    key: 'linkedin',
    source: 'CV · Contact',
    text: `LinkedIn: ${profile.socials.find((s) => s.label === 'LinkedIn').url.replace(/^https?:\/\/(www\.)?/, '')}`,
  });
  add({
    id: 'github',
    key: 'github',
    source: 'CV · Contact',
    text: `GitHub: ${profile.socials.find((s) => s.label === 'GitHub').url.replace(/^https?:\/\/(www\.)?/, '')}`,
  });

  return out;
}

const K1 = 1.2;
const B = 0.5;
const TAG_WEIGHT = 0.5;
const MIN_SCORE = 1.2;
const MERGE_RATIO = 0.9;

const CHUNKS = buildChunks().map((c) => {
  const textTokens = tokensOf(c.text);
  const tagTokens = tokensOf((c.tags || []).join(' '));
  const tf = new Map();
  for (const t of textTokens) tf.set(t, (tf.get(t) || 0) + 1);
  for (const t of tagTokens) tf.set(t, (tf.get(t) || 0) + TAG_WEIGHT);
  const headerTokens = new Set(c.roleHeader ? tokensOf(c.roleHeader) : []);
  const bullets = c.bullets
    ? c.bullets.map((b) => ({ text: b, tokens: new Set(tokensOf(b)) }))
    : null;
  return {
    ...c,
    tf,
    headerTokens,
    bullets,
    dl: textTokens.length + tagTokens.length * TAG_WEIGHT,
    vocab: new Set([...textTokens, ...tagTokens]),
  };
});

const VOCAB = new Set();
for (const c of CHUNKS) for (const t of c.vocab) VOCAB.add(t);

const AVGDL = CHUNKS.reduce((n, c) => n + c.dl, 0) / CHUNKS.length;
const N = CHUNKS.length;

const IDF = new Map();
for (const c of CHUNKS) {
  for (const t of c.vocab) IDF.set(t, (IDF.get(t) || 0) + 1);
}
for (const [t, df] of IDF) IDF.set(t, Math.log(1 + (N - df + 0.5) / (df + 0.5)));

// ---------- guards ----------

const EMPLOYERS = new Set(['hsbc', 'kobu', 'independent', 'freelance', 'commerce']);
const DURATION = new Set(['year', 'month', 'week', 'day', 'decade', 'long']);

// "Did he work at Google?" -> Google is not an employer in the CV, so refuse.
// (Google only appears in the CV as "Google Cloud Logging", a product name.)
export function violatesEmployerGuard(question) {
  const s = normalize(question);
  const m = s.match(
    /\b(work|works|worked|working|employ|employed|employment|job|role|position)\b[^.;?!]*?\b(at|for)\s+((?:[a-z0-9.+#-]+\s*){1,3})/,
  );
  if (!m) return false;
  const words = m[3]
    .split(' ')
    .map((w) => w.replace(/^\.+|\.+$/g, ''))
    .filter((w) => w.length > 1 && !STOP.has(w));
  if (!words.length) return false;
  const first = stem(words[0]);
  if (/\d/.test(first) || DURATION.has(first)) return false;
  const alias = ALIASES[first];
  const head = alias ? alias[0] : first;
  return !EMPLOYERS.has(head);
}

// ---------- answer ----------

const identityChunk = CHUNKS.find((c) => c.id === 'identity');
const IDENTITY =
  /^(who is (andrew|he|him)|who are you|tell me about (andrew|him|yourself)|about (andrew|him|yourself)|introduce (yourself|andrew)|what does (andrew|he) do)\b/;

const SMALLTALK = [
  {
    re: /^(hi|hello|hey|hiya|yo|greetings|good (morning|afternoon|evening))\b/,
    text: "Hi! Ask me about Andrew's experience, skills, projects or education. I only quote his résumé.",
  },
  {
    re: /^(thanks|thank you|cheers|great|awesome|perfect|cool|nice)\b/,
    text: "You're welcome. Anything else from Andrew's résumé?",
  },
  {
    re: /^(bye|goodbye|see you|later)\b/,
    text: 'Thanks for stopping by. You can reach Andrew at androyt1@gmail.com.',
  },
];

function refuse() {
  return { text: NO_ANSWER, source: null, refused: true };
}

// Words that can be part of a "where is the CV" question without needing a CV chunk.
const CV_EXTRA = new Set([
  'cv', 'resume', 'pdf', 'download', 'get', 'send', 'share', 'view', 'see', 'open',
  'link', 'file', 'copy', 'button', 'find', 'read', 'access', 'grab',
]);

// A fixed answer about the PDF itself (not a CV fact), so the server never
// sends it to the LLM.
function cvAnswer() {
  return {
    text: `Yes — use the "Download CV" button at the top of this page, or open the PDF directly: ${profile.website}/andrew-cv.pdf`,
    source: 'CV · Download',
    fixed: true,
  };
}

// Availability: profile.availability lives in resume.js. The notice period is
// not in the CV, so the answer says that and gives the email instead of guessing.
function isAvailabilityQuestion(norm) {
  if (
    /\bnotice (period|time)\b|\bstart date\b|\bwhen can (he|andrew) start\b|\bcan (he|andrew) start\b|\bstart immediately\b|\bopen to (work|roles|senior roles|new roles|opportunities|offers)\b|\blooking for (work|a job|a role|roles|a new role)\b/.test(
      norm,
    )
  ) {
    return true;
  }
  if (/\bavailab(le|ility)\b/.test(norm)) {
    // "available for a call" or "available in his stack" are not about hiring.
    if (/\b(call|chat|meeting|interview|coffee|tech|tool|skill|stack|project|api|library|framework|cv|resume|pdf|download)\b/.test(norm)) {
      return false;
    }
    return true;
  }
  return false;
}

function availabilityAnswer() {
  return {
    text: `Yes — Andrew is ${lowerFirst(profile.availability)} and open to senior roles. His notice period is not listed in his résumé, so email ${profile.email} to ask.`,
    source: 'CV · Availability',
    fixed: true,
  };
}

// ---------- Skill evidence answers ----------
// "Is he good with React?" asks how Andrew uses a skill. The answer names the
// skill from resume.js and lists every résumé line that mentions it (profile,
// roles, projects, courses). Every line is quoted from the résumé.

const SKILL_ITEMS = skillGroups
  .flatMap((g) => [
    ...g.core.map((name) => ({ name, group: g.title, core: true })),
    ...g.also.map((name) => ({ name, group: g.title, core: false })),
  ])
  .map((item) => {
    const primaryName = item.name.replace(/\s*\([^)]*\)\s*$/, '').trim();
    return { ...item, primaryName, primaryTokens: tokensOf(primaryName), allTokens: tokensOf(item.name) };
  });

// Words that can sit next to a skill name without changing the question.
const SKILL_PROBE = new Set([
  'experience', 'project', 'skill', 'knowledge', 'background', 'profile', 'level', 'detail', 'details',
]);

// Word-boundary, case-insensitive match that accepts a plural (Design System(s)).
function termRegex(term) {
  let core = term;
  let plural = false;
  if (!/^[A-Z0-9()&.+#/ -]+$/.test(core)) {
    if (/s$/i.test(core) && !/ss$/i.test(core)) core = core.slice(0, -1);
    plural = true;
  }
  const body =
    core.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + (plural ? 's?' : '');
  return new RegExp(`(?:^|[^a-z0-9])${body}(?![a-z0-9])`, 'i');
}

function sentences(text) {
  // Split after . ! ? only when a space follows, so "Next.js" stays in one piece.
  return String(text || '').split(/(?<=[.!?])\s+/).filter(Boolean);
}

function joinList(list) {
  if (list.length < 2) return list[0] || '';
  return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
}

function skillEvidenceAnswer(qTokens) {
  const coverage = qTokens.filter((t) => !SKILL_PROBE.has(t));
  if (!coverage.length) return null;
  const covered = new Set(coverage);
  const fit = SKILL_ITEMS.filter(
    (it) => it.primaryTokens.length && it.primaryTokens.every((t) => covered.has(t)),
  );
  if (!fit.length) return null;

  // Pick the fewest skill entries that cover every skill word in the question.
  const uncovered = new Set(coverage);
  const chosen = [];
  while (uncovered.size && chosen.length < 3) {
    const next = fit
      .filter((it) => !chosen.includes(it))
      .map((it) => ({ it, gain: it.allTokens.filter((t) => uncovered.has(t)).length }))
      .filter((c) => c.gain > 0)
      .sort(
        (a, b) =>
          b.gain - a.gain ||
          Number(b.it.core) - Number(a.it.core) ||
          a.it.primaryName.length - b.it.primaryName.length,
      )[0];
    if (!next) break;
    chosen.push(next.it);
    next.it.allTokens.forEach((t) => uncovered.delete(t));
  }
  if (uncovered.size || !chosen.length) return null;

  const head = `${chosen.map((it) => `${it.name} — ${it.group} (${it.core ? 'core skill' : 'also used'})`).join('; ')}.`;
  const lines = [];
  const seen = new Set();
  const add = (line) => {
    if (line && !seen.has(line)) {
      seen.add(line);
      lines.push(line);
    }
  };

  for (const it of chosen) {
    const re = termRegex(it.primaryName);
    for (const s of sentences(profile.summary)) if (re.test(s)) add(`Profile: ${s.trim()}`);
    for (const job of experience) {
      const hits = job.bullets.filter((b) => re.test(b));
      if (hits.length) {
        for (const bullet of hits) add(`${job.company}: ${bullet}`);
      } else if (job.context && re.test(job.context)) {
        add(`${job.company}: ${job.context}`);
      }
    }
    const stackHits = [];
    for (const p of projects) {
      if (p.stack.some((s) => re.test(s))) stackHits.push(p.title);
      if (re.test(p.tagline)) add(`${p.title}: ${p.tagline}`);
      for (const s of sentences(p.description)) if (re.test(s)) add(`${p.title}: ${s.trim()}`);
    }
    if (stackHits.length) {
      add(`Projects: ${joinList(stackHits)} ${stackHits.length > 1 ? 'list' : 'lists'} ${it.primaryName} in the stack.`);
    }
    for (const ed of education) if (re.test(`${ed.title} ${ed.place}`)) add(`Education: ${ed.title} — ${ed.place}`);
  }

  return {
    text: [head, ...lines.slice(0, 8).map((l) => `• ${l}`)].join('\n'),
    source: `CV · ${chosen.map((it) => it.primaryName).join(' + ')}`,
    fixed: true,
  };
}

function scoreChunk(chunk, qTokens) {
  let score = 0;
  const denom = K1 * (1 - B + (B * chunk.dl) / AVGDL);
  for (const t of qTokens) {
    const w = chunk.tf.get(t) || 0;
    if (!w) continue;
    score += (IDF.get(t) || 0) * ((w * (K1 + 1)) / (w + denom));
  }
  return score;
}

// For a role chunk, show only the bullets that match specific query words.
// A question about the company (only header words match) shows the whole role.
function renderChunk(chunk, qTokens) {
  if (!chunk.bullets) return chunk.text;
  const bulletOnly = qTokens.filter((t) => !chunk.headerTokens.has(t));
  if (bulletOnly.length) {
    const matched = chunk.bullets.filter((b) => bulletOnly.some((t) => b.tokens.has(t)));
    if (matched.length && matched.length < chunk.bullets.length) {
      return `${chunk.roleHeader}${chunk.context ? `\n${chunk.context}` : ''}\n${matched.map((b) => `• ${b.text}`).join('\n')}`;
    }
  }
  return chunk.text;
}

/**
 * Answer a question from Andrew's résumé only.
 * @returns {{ text: string, source: string | null, refused?: boolean }}
 */
export function getAnswer(question) {
  const raw = String(question || '').trim();
  if (!raw) return refuse();
  const norm = normalize(raw);

  for (const s of SMALLTALK) {
    if (s.re.test(norm)) return { text: s.text, source: null };
  }
  if (IDENTITY.test(norm)) return { text: identityChunk.text, source: identityChunk.source };

  // "Can I download his CV?" / "Does he have a resume?" -> point to the PDF.
  if (/\b(download|pdf|cv|resume)\b/.test(norm)) {
    const rest = tokensOf(norm, false).filter((t) => !STOP.has(t) && !CV_EXTRA.has(t));
    if (!rest.length) return cvAnswer();
  }

  // "Is he available for work?" / "What is his notice period?"
  if (isAvailabilityQuestion(norm)) return availabilityAnswer();

  if (violatesEmployerGuard(raw)) return refuse();

  const qTokens = queryTokens(raw);
  if (!qTokens.length) return refuse();

  // Grounding gate: every content word must exist in the résumé.
  if (qTokens.some((t) => !VOCAB.has(t))) return refuse();

  // A question about a named skill gets the skill line plus the résumé lines
  // that mention it ("is Andrew good with React?" -> React evidence).
  const evidence = skillEvidenceAnswer(qTokens);
  if (evidence) return evidence;

  const rawTokens = tokensOf(raw, false);
  const skills = CHUNKS.find((c) => c.id === 'skills');
  const isContactKey = qTokens.length === 1 && CHUNKS.some((c) => c.key === qTokens[0]);
  const scored = CHUNKS.map((chunk) => {
    let score = scoreChunk(chunk, qTokens);
    if (score && chunk.employer && chunk.employer.some((t) => qTokens.includes(t))) score *= 3;
    if (score && chunk.titleTokens && chunk.titleTokens.every((t) => rawTokens.includes(t))) score *= 3;
    if (score && chunk === skills && qTokens.length === 1 && skills.tf.has(qTokens[0]) && !isContactKey) score *= 2.2;
    return { chunk, score };
  })
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score);

  if (!scored.length || scored[0].score < MIN_SCORE) return refuse();

  // Merge exact ties from the same source (for example both education items).
  const top = scored[0];
  const picked = [top];
  for (const c of scored.slice(1)) {
    if (picked.length >= 3) break;
    if (c.score < top.score * MERGE_RATIO) break;
    if (!c.chunk.merge || !top.chunk.merge) continue;
    picked.push(c);
  }

  const text = picked.map((c) => renderChunk(c.chunk, qTokens)).join('\n');
  const sources = [...new Set(picked.map((c) => c.chunk.source))];
  return { text, source: sources.join(' · ') };
}
