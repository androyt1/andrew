// Public assets live under the site base: '/' locally, '/andrew/' on GitHub Pages.
const asset = (path) => `${import.meta.env?.BASE_URL ?? '/'}${path}`;

export const profile = {
  firstName: 'Andrew',
  lastName: 'Aghoghovwia',
  role: 'Senior Frontend & AI Engineer',
  tagline: 'React, Next.js & Agentic AI Platforms',
  email: 'androyt1@gmail.com',
  phone: '+44 7821 460751',
  location: 'Carshalton, London, UK',
  website: 'andrew-dusky.vercel.app',
  // Shown in the hero and used by Ask AI for availability questions.
  availability: 'Available for select work',
  socials: [
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/andrew-aghoghovwia' },
    { label: 'GitHub', url: 'https://github.com/androyt1' },
  ],
  summary:
    'Senior Frontend Engineer with 10+ years building enterprise web applications with React, Next.js and TypeScript. Expert in frontend architecture, reusable components, state management, API integration and asynchronous workflows. Builds AI-powered applications with LangChain, LangGraph and RAG, including agentic workflows, human-in-the-loop processes, evaluation and monitoring.',
};

export const stats = [
  { value: '10+', label: 'Years shipping production frontends' },
  { value: '70%+', label: 'Test coverage on enterprise features at HSBC' },
  { value: '<100ms', label: 'Response times on AI dashboards' },
  { value: '30%', label: 'Faster page loads after legacy rewrite' },
];

export const experience = [
  {
    company: 'Independent / Freelance',
    role: 'AI & Frontend Engineer',
    period: '08/2023 — Present',
    location: 'Remote, UK',
    context: 'Independent AI and frontend engineering work, remote from the UK.',
    bullets: [
      'Engineered production RAG pipelines using Python, OpenAI and Anthropic Claude LLM, Gemini Vision, Pinecone and Weaviate — shipping context-aware AI responses with source citations, grounding techniques and rigorous prompt evaluation.',
      'Built conversational AI for customer service (voice & chat) using OpenAI and Anthropic Claude LLM.',
      'Built agentic workflows in LangGraph — self-grading RAG, multi-hop retrieval, human-in-the-loop agents and conversational RAG with persistent memory.',
      'Shipped voice-enabled AI interfaces in Next.js/React, covering loading states, citation rendering and graceful error handling.',
      'Implemented LangSmith tracing and RAGAS/openevals evaluation frameworks to measure faithfulness, context relevance and answer correctness end-to-end.',
      'Architected scalable dashboards with Next.js App Router, edge/serverless functions, shadcn/ui and Storybook; achieved sub-100 ms response times.',
    ],
  },
  {
    company: 'HSBC',
    role: 'Senior Frontend Developer',
    period: '12/2022 — 08/2023',
    location: 'Leeds, UK',
    context: 'Global banking group — enterprise banking interfaces built on the Masala Design System.',
    bullets: [
      'Developed enterprise banking interfaces using React, TypeScript and the Masala Design System.',
      'Built key application features, including site-wide settings, user onboarding workflows and operational pages.',
      'Implemented Role-Based Access Control (RBAC) across the application, restricting access to features and actions based on user roles.',
      'Contributed to a configuration-driven UI platform that dynamically generated reusable React components from JSON configurations.',
      'Designed and implemented a high-performance log viewer inspired by Google Cloud Logging, displaying thousands of records with multiple filtering capabilities.',
      'Developed custom window virtualisation to render large datasets efficiently and maintain responsive scrolling.',
      'Integrated frontend features with backend APIs and investigated communication issues across Java, Kafka and RabbitMQ.',
      'Optimised React rendering using memoisation, code splitting and lazy loading; achieved over 70% code coverage with unit, integration and end-to-end tests.',
    ],
  },
  {
    company: 'E-Commerce',
    role: 'Lead Frontend Developer (Contract)',
    period: '02/2021 — 11/2022',
    location: 'Remote',
    context: 'Contract lead role on 10+ e-commerce storefronts built with Next.js, Tailwind CSS and Shopify APIs.',
    bullets: [
      'Delivered 10+ high-performance e-commerce platforms with Next.js, TypeScript, Tailwind CSS and Shopify APIs.',
      'Designed custom admin dashboards with D3.js and Chart.js for sales analytics, conversion funnels and operational reporting.',
      'Integrated GTM, GA4 and Facebook Pixel; automated SEO audits to track and improve search performance.',
    ],
  },
  {
    company: 'Kobu Innovative Solutions',
    role: 'Full Stack Web Developer',
    period: '2016 — 2020',
    location: 'Warri, Nigeria',
    context: 'Full-stack product work in Warri, Nigeria — React/Vue rewrite, real-time chat and e-commerce builds.',
    bullets: [
      'Led a frontend rewrite from legacy code to React and Vue, improving page load times and UX metrics by 30%.',
      'Implemented WebSockets for real-time chat, live notifications and dynamic content updates.',
      'Built full-stack e-commerce solutions integrating Stripe, PayPal and mobile payment gateways.',
    ],
  },
];

// `url` (live demo), `repo` (source code) and `result` (one outcome line) are
// optional. Fill in the real values and the card shows the link button, makes
// the image clickable and prints the result. Empty values show nothing.
export const projects = [
  {
    index: '01',
    title: 'DEVLENS',
    year: '2026',
    tagline: 'AI GitHub repo analyser',
    description:
      'Analyses public repositories and auto-generates codebase summaries, stack breakdowns, code-quality reports and README drafts.',
    stack: ['React', 'TypeScript', 'Claude API'],
    variant: 'devlens',
    url: '',
    repo: '',
    result: '',
    image: asset('images/devlens.jpg'),
  },
  {
    index: '02',
    title: 'RAG CV',
    year: '2026',
    tagline: 'Voice RAG assistant',
    description:
      'A production RAG pipeline that ingests résumé data into Pinecone and answers recruiter questions out loud — voice queries in, traced and cited responses back.',
    stack: ['Python', 'FastAPI', 'LangGraph', 'Pinecone', 'LangSmith', 'Next.js'],
    variant: 'voice',
    url: '',
    repo: '',
    result: '',
    image: asset('images/voice.jpg'),
  },
  {
    index: '03',
    title: 'STUDY AI',
    year: '2026',
    tagline: 'AI study companion',
    description:
      'A context-aware assistant that lets users upload documents and query them in natural language, with multimodal PDF analysis.',
    stack: ['Next.js', 'OpenAI', 'Gemini Vision', 'RAG'],
    variant: 'studyai',
    url: '',
    repo: '',
    result: '',
    image: asset('images/studyai.jpg'),
  },
  {
    index: '04',
    title: 'LIVE BOARD',
    year: '2026',
    tagline: 'Real-time collaboration',
    description:
      'A collaborative workspace with live cursors, threaded comments and Markdown autosave — Google Docs-style interactions.',
    stack: ['React', 'WebSockets', 'Supabase', 'TypeScript', 'Next.js'],
    variant: 'board',
    url: '',
    repo: '',
    result: '',
    image: asset('images/board.jpg'),
  },
];

// Each group lists core skills first; secondary tools sit under "Also used".
// Ask AI reads both lists.
export const skillGroups = [
  {
    title: 'Frontend Engineering',
    core: ['React', 'TypeScript', 'Next.js (App Router)', 'Tailwind CSS', 'shadcn/ui', 'Storybook', 'Zustand', 'TanStack Query'],
    also: ['Vue.js', 'Radix UI', 'Material UI', 'AG Grid', 'Redux Toolkit', 'GraphQL', 'Micro-frontend'],
  },
  {
    title: 'AI Engineering',
    core: ['Python', 'LangChain', 'LangGraph', 'RAG', 'Agentic Workflows', 'Prompt Engineering', 'OpenAI API', 'Pinecone'],
    also: ['LangSmith', 'Agentic design patterns', 'Orchestration', 'Multi-hop RAG', 'Human-in-the-loop', 'Gemini Vision', 'Weaviate', 'FAISS', 'RAGAS', 'openevals', 'AI security & compliance'],
  },
  {
    title: 'Platform & Delivery',
    core: ['AWS (Lambda, S3, CodePipeline)', 'Azure (Static Web Apps, Pipelines)', 'Docker', 'Node.js', 'FastAPI', 'REST APIs', 'GitHub Actions'],
    also: ['Kubernetes', 'Git', 'CI/CD', 'Jenkins', 'SonarQube'],
  },
  {
    title: 'Design & Craft',
    core: ['Figma', 'Design Systems', 'WebSockets', 'Supabase', 'Claude Code', 'GitHub Copilot'],
    also: ['Codex', 'Cursor'],
  },
  {
    title: 'Testing & Quality',
    core: ['Jest', 'Vitest', 'Cypress', 'Playwright'],
    also: [],
  },
];

export const education = [
  { title: 'B.Sc. Library & Information Science', place: 'Delta State University, Nigeria' },
  { title: 'Code Warrior White Belt', place: 'React Security — XSS, SQL injection prevention' },
];

export const marqueeItems = [
  'React', 'Next.js', 'TypeScript', 'LangGraph', 'RAG Pipelines', 'Agentic AI', 'Voice Interfaces', 'Design Systems', 'Three.js', 'WebSockets',
];
