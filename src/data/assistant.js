// Local, browser-only knowledge base for the "Ask my AI" assistant.
// Every answer is grounded in Andrew's CV and this site — no network calls.

export const GREETING =
  "Hi — I'm Andrew's AI assistant. I answer from his CV and this site. Ask me about his experience, stack, projects or availability.";

export const SUGGESTIONS = [
  "What's Andrew's experience with RAG and agents?",
  "What's his frontend stack?",
  "Is he available for work?",
  'Tell me about his time at HSBC.',
  'What projects has he built?',
];

export const FALLBACK =
  "I don't have that in Andrew's CV yet. Try asking about his experience, frontend or AI stack, projects, or availability — or email androyt1@gmail.com.";

// Matching rules: single words score 1 each, phrases (with spaces) score 3.
// Specific topics come before the general "experience" entry so ties pick the topic.
const KB = [
  {
    keys: ['hi', 'hello', 'hey', 'yo', 'morning', 'afternoon', 'evening'],
    answer: "Hi! Ask me about Andrew's experience, stack, projects or availability.",
  },
  {
    keys: ['thanks', 'thank you', 'cheers', 'great', 'awesome', 'nice', 'cool', 'perfect'],
    answer: "You're welcome. Anything else you'd like to know about Andrew?",
  },
  {
    keys: ['bye', 'goodbye', 'see you', 'later'],
    answer: 'Thanks for stopping by — if you’d like to talk, email androyt1@gmail.com.',
  },
  {
    keys: ['about andrew', 'about himself', 'tell me about him', 'tell me about yourself', 'who is andrew', 'who is he', 'introduce andrew', 'yourself', 'introduce', 'introduction', 'summary', 'profile', 'overview', 'bio', 'who', 'background'],
    answer:
      'Andrew Aghoghovwia is a Senior Frontend & AI Engineer based in Carshalton, London, UK. He has 10+ years building production web products — React and TypeScript on the surface, Python AI systems underneath. Right now he builds agentic LLM workflows, RAG pipelines and voice-enabled AI interfaces.',
  },
  {
    keys: ['devlens', 'github', 'repo', 'repos', 'repository', 'repositories', 'readme', 'codebase', 'code quality', 'code-quality', 'analyser', 'analyzer'],
    answer:
      'DEVLENS is an AI GitHub repo analyser. It analyses public repositories and auto-generates codebase summaries, stack breakdowns, code-quality reports and README drafts. Built with React, TypeScript and the Claude API.',
  },
  {
    keys: ['rag cv', 'ragcv', 'cv', 'resume', 'résumé', 'voice assistant', 'voice rag', 'recruiter'],
    answer:
      'RAG CV is a production RAG pipeline that ingests résumé data into Pinecone and answers recruiter questions out loud — voice queries in, traced and cited responses back. Built with Python, FastAPI, LangGraph and Pinecone, with Next.js and LangSmith tracing.',
  },
  {
    keys: ['study ai', 'studyai', 'study', 'companion', 'pdf', 'pdfs', 'documents', 'document', 'student', 'students', 'multimodal', 'gemini vision'],
    answer:
      'STUDY AI is an AI study companion: a context-aware assistant that lets users upload documents and query them in natural language, with multimodal PDF analysis. Built with Next.js, OpenAI and Gemini Vision.',
  },
  {
    keys: ['live board', 'liveboard', 'board', 'collaboration', 'collaborative', 'workspace', 'cursors', 'live cursors', 'comments', 'markdown', 'autosave', 'supabase', 'websocket', 'websockets', 'real-time', 'realtime', 'google docs'],
    answer:
      'LIVE BOARD is a real-time collaborative workspace with live cursors, threaded comments and Markdown autosave — Google Docs-style interactions. Built with React, WebSockets and Supabase.',
  },
  {
    keys: ['project', 'projects', 'work', 'built', 'portfolio', 'case study', 'case studies', 'shipped', 'products', 'apps', 'applications'],
    answer:
      'Andrew’s selected projects:\n• DEVLENS — AI GitHub repo analyser (React, TypeScript, Claude API)\n• RAG CV — voice RAG assistant over résumé data (Python, FastAPI, LangGraph, Pinecone)\n• STUDY AI — AI study companion for documents and PDFs (Next.js, OpenAI, Gemini Vision)\n• LIVE BOARD — real-time collaborative workspace (React, WebSockets, Supabase)',
  },
  {
    keys: ['rag', 'retrieval', 'langgraph', 'langchain', 'agent', 'agents', 'agentic', 'llm', 'llms', 'pinecone', 'weaviate', 'faiss', 'multi-hop', 'self-grading', 'langsmith', 'ragas', 'openevals', 'grounding', 'grounded', 'prompt', 'prompts', 'orchestration', 'human-in-the-loop', 'memory'],
    answer:
      'Andrew builds production RAG pipelines with Python, OpenAI, Anthropic Claude and Gemini Vision, using Pinecone, Weaviate and FAISS for retrieval. His agentic work in LangGraph covers self-grading RAG, multi-hop retrieval, human-in-the-loop workflows and conversational RAG with persistent memory. He traces runs in LangSmith and measures faithfulness, context relevance and answer correctness with RAGAS and openevals — then ships it as voice and chat interfaces in Next.js and React with citations, loading states and graceful error handling.',
  },
  {
    keys: ['ai', 'python', 'openai', 'claude', 'anthropic', 'gemini', 'prompt engineering', 'evaluation', 'ai security', 'compliance', 'machine learning', 'artificial intelligence'],
    answer:
      'Andrew’s AI stack: Python, LangChain, LangGraph, LangSmith, RAG, agentic workflows and prompt engineering, with OpenAI, Claude and Gemini models. Retrieval runs on Pinecone, Weaviate or FAISS, and he evaluates quality with LangSmith tracing, RAGAS and openevals — with AI security and compliance in mind.',
  },
  {
    keys: ['frontend', 'front-end', 'front end', 'react', 'typescript', 'next.js', 'nextjs', 'next js', 'vue', 'vue.js', 'tailwind', 'shadcn', 'radix', 'mui', 'material ui', 'ag grid', 'redux', 'zustand', 'tanstack', 'graphql', 'micro-frontend', 'micro-frontends', 'micro frontend'],
    answer:
      'On the frontend Andrew works mostly with React, TypeScript and Next.js (App Router), plus Vue.js, Tailwind CSS, shadcn/ui, Radix UI, Material UI, AG Grid and Storybook. For state and data he uses Redux Toolkit, Zustand and TanStack Query, and he has built GraphQL and micro-frontend architectures.',
  },
  {
    keys: ['aws', 'azure', 'docker', 'kubernetes', 'node', 'node.js', 'fastapi', 'rest', 'api', 'apis', 'ci/cd', 'cicd', 'github actions', 'jenkins', 'devops', 'cloud', 'deploy', 'deployment', 'sonarqube', 'git', 'pipeline', 'pipelines', 'delivery'],
    answer:
      'For platform and delivery Andrew uses AWS (Lambda, S3, CodePipeline) and Azure (Static Web Apps, Pipelines), plus Docker, Kubernetes, Node.js and FastAPI. He works with REST APIs, Git, GitHub Actions, Jenkins, SonarQube and full CI/CD pipelines.',
  },
  {
    keys: ['test', 'tests', 'testing', 'jest', 'vitest', 'cypress', 'playwright', 'coverage', 'quality', 'qa', 'e2e'],
    answer:
      'Testing and quality: Jest, Vitest, Cypress and Playwright, with unit, integration and end-to-end coverage. At HSBC he took enterprise features past 70% code coverage, and for AI systems he uses LangSmith tracing, RAGAS and openevals to evaluate answers.',
  },
  {
    keys: ['design', 'design system', 'design systems', 'figma', 'accessibility', 'accessible', 'wcag', 'animation', 'motion', 'ux', 'storybook', 'interface', 'interfaces'],
    answer:
      'Andrew cares about design craft and accessibility: design systems, Figma, shadcn/ui, Radix UI, Material UI and Storybook, with motion, keyboard access and WCAG AA contrast built in — like this site.',
  },
  {
    keys: ['voice', 'speech', 'speak', 'audio', 'tts', 'stt', 'spoken', 'out loud'],
    answer:
      'Voice is a core theme in Andrew’s work: he has built voice and chat customer-service assistants with OpenAI and Claude, a voice-first RAG assistant that answers recruiters out loud (RAG CV), and voice-enabled Next.js interfaces with loading states, citation rendering and graceful error handling.',
  },
  {
    keys: ['skill', 'skills', 'stack', 'technologies', 'tech', 'tools', 'toolkit', 'expertise', 'expert', 'strengths', 'why hire', 'good fit', 'what can he do'],
    answer:
      'Andrew’s toolkit spans four layers: frontend (React, TypeScript, Next.js, Tailwind, shadcn/ui, Vue), AI (Python, LangChain, LangGraph, RAG, OpenAI, Claude, Gemini, Pinecone, Weaviate, LangSmith, RAGAS), platform (AWS, Azure, Docker, Kubernetes, FastAPI, Node.js, CI/CD) and quality (Jest, Vitest, Cypress, Playwright).',
  },
  {
    keys: ['performance', 'fast', 'speed', 'metrics', 'achievement', 'achievements', 'accomplishment', 'accomplishments', 'biggest', 'results', 'impact', '100ms', '<100ms', 'load time', 'page load', 'numbers', 'stats'],
    answer:
      'Highlights: 10+ years shipping production frontends, 70%+ test coverage on enterprise features at HSBC, sub-100 ms response times on AI dashboards, and 30% faster page loads after a legacy frontend rewrite.',
  },
  {
    keys: ['hsbc', 'bank', 'banking', 'masala', 'leeds', 'log viewer', 'rbac', 'virtualisation', 'kafka', 'rabbitmq', 'onboarding', 'java'],
    answer:
      'At HSBC Andrew was a Senior Frontend Developer (2022 – 2023) in Leeds, building enterprise banking interfaces with React, TypeScript and the Masala Design System. He shipped onboarding workflows, role-based access control, a configuration-driven UI platform and a high-performance log viewer with custom window virtualisation. He also pushed React rendering performance and took enterprise features past 70% test coverage.',
  },
  {
    keys: ['e-commerce', 'ecommerce', 'shopify', 'shop', 'store', 'd3', 'chart.js', 'ga4', 'seo', 'analytics', 'pixel'],
    answer:
      'In 2021 – 2022 Andrew led frontend for e-commerce contracts: 10+ high-performance Next.js, TypeScript, Tailwind and Shopify platforms, D3.js and Chart.js admin dashboards for sales analytics, and GTM, GA4 and Facebook Pixel tracking with automated SEO audits.',
  },
  {
    keys: ['kobu', 'warri', 'nigeria', 'rewrite', 'payments', 'stripe', 'paypal'],
    answer:
      'From 2016 to 2020 Andrew was a Full Stack Developer at Kobu Innovative Solutions in Warri, Nigeria. He led a frontend rewrite to React and Vue that cut page loads by 30%, added real-time WebSockets for chat and live notifications, and integrated Stripe, PayPal and mobile payment gateways.',
  },
  {
    keys: ['education', 'degree', 'university', 'bsc', 'b.sc', 'library', 'information science', 'delta state', 'certification', 'certified', 'code warrior', 'white belt', 'xss', 'sql injection'],
    answer:
      'Andrew holds a B.Sc. in Library & Information Science from Delta State University, Nigeria, and a Code Warrior White Belt in React security (XSS and SQL injection prevention).',
  },
  {
    keys: ['available', 'available for work', 'availability', 'open to work', 'open to roles', 'open to senior', 'hiring', 'hire', 'opportunity', 'opportunities', 'roles', 'role', 'job', 'jobs', 'freelance', 'contract', 'notice', 'start date'],
    answer:
      'Yes — Andrew is open to senior frontend and AI engineering roles. He is based in Carshalton, London, UK, and works well remote-first. The quickest way to reach him is androyt1@gmail.com.',
  },
  {
    keys: ['contact', 'email', 'mail', 'phone', 'call', 'number', 'reach', 'linkedin', 'get in touch', 'talk', 'connect'],
    answer:
      'You can reach Andrew at androyt1@gmail.com or +44 7821 460751. He is on LinkedIn at linkedin.com/in/andrew-aghoghovwia and on GitHub at github.com/androyt1. Based in Carshalton, London, UK.',
  },
  {
    keys: ['location', 'where', 'based', 'live', 'london', 'uk', 'united kingdom', 'remote', 'relocate', 'relocation', 'onsite', 'hybrid', 'timezone', 'time zone', 'travel', 'carshalton'],
    answer:
      'Andrew is based in Carshalton, London, UK. He works remote-first and has worked with UK and international teams.',
  },
  {
    keys: ['experience', 'history', 'career', 'timeline', 'years', 'worked', 'companies', 'employment', 'long'],
    answer:
      'Andrew has 10+ years in production software: Independent AI & Frontend Engineer (2023 – now), Senior Frontend Developer at HSBC (2022 – 2023), Lead Frontend Developer on e-commerce contracts (2021 – 2022), and Full Stack Developer at Kobu Innovative Solutions (2016 – 2020).',
  },
];

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9.+#/<>\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getAnswer(question) {
  const text = ` ${tokenize(question)} `;
  if (!text.trim()) return FALLBACK;
  // Strip leading/trailing dots so "HSBC." matches "hsbc" while "next.js" stays whole.
  const tokens = new Set(
    text
      .split(' ')
      .map((t) => t.replace(/^\.+|\.+$/g, ''))
      .filter(Boolean),
  );

  let best = null;
  let bestScore = 0;

  for (const item of KB) {
    let score = 0;
    for (const key of item.keys) {
      if (key.includes(' ')) {
        if (text.includes(` ${key} `) || text.includes(key)) score += 3;
      } else if (tokens.has(key)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  return best ? best.answer : FALLBACK;
}
