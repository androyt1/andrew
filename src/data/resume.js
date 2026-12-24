// Public assets live under the site base: '/' locally, '/andrew/' on GitHub Pages.
const asset = (path) => `${import.meta.env.BASE_URL}${path}`;

export const profile = {
  firstName: 'Andrew',
  lastName: 'Aghoghovwia',
  role: 'Senior Frontend & AI Engineer',
  tagline: 'React, Next.js & Agentic AI Platforms',
  email: 'androyt1@gmail.com',
  phone: '+44 7821 460751',
  location: 'Carshalton, London, UK',
  website: 'andrew-aghoghovwia.vercel.app',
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
    bullets: [
      'Led a frontend rewrite from legacy code to React and Vue, improving page load times and UX metrics by 30%.',
      'Implemented WebSockets for real-time chat, live notifications and dynamic content updates.',
      'Built full-stack e-commerce solutions integrating Stripe, PayPal and mobile payment gateways.',
    ],
  },
];

export const projects = [
  {
    index: '01',
    title: 'Meridian',
    year: '2026',
    tagline: 'Live-data AI assistant for commerce',
    description:
      'An AI assistant that answers directly from live Postgres — product specs, policy docs and order history. Row-level security enforces strict tenant isolation.',
    stack: ['React', 'TypeScript', 'Next.js', 'OpenAI LLM', 'RAG', 'Stripe', 'Vercel'],
    variant: 'meridian',
    image: asset('images/meridian.jpg'),
  },
  {
    index: '02',
    title: 'RAG CV Assistant',
    year: '2026',
    tagline: 'Voice-first recruiter assistant',
    description:
      'A production RAG pipeline that ingests résumé data into Pinecone and answers recruiter questions with traced, cited responses over voice.',
    stack: ['React', 'Next.js', 'TypeScript', 'Python', 'FastAPI', 'LangChain', 'LangGraph', 'Pinecone', 'LangSmith', 'Three.js'],
    variant: 'voice',
    image: asset('images/voice.jpg'),
  },
  {
    index: '03',
    title: 'Marginalia',
    year: '2026',
    tagline: 'Interrogate any PDF by voice or text',
    description:
      'Upload a PDF and question it by voice or text. Semantic search through pgvector delivers streamed, cited answers.',
    stack: ['Next.js', 'React', 'TypeScript', 'Supabase (pgvector)', 'OpenAI', 'Vercel'],
    variant: 'marginalia',
    image: asset('images/marginalia.jpg'),
  },
  {
    index: '04',
    title: 'Collaboration Board',
    year: '2026',
    tagline: 'Real-time workspace, Google-Docs style',
    description:
      'A collaborative board with live cursors, threaded comments and Markdown autosave — built for teams that think in real time.',
    stack: ['React', 'WebSockets', 'Supabase', 'TypeScript', 'Next.js', 'Vercel'],
    variant: 'board',
    image: asset('images/board.jpg'),
  },
];

export const skillGroups = [
  {
    title: 'Frontend Engineering',
    items: ['React', 'TypeScript', 'Next.js (App Router)', 'Vue.js', 'Tailwind CSS', 'shadcn/ui', 'Radix UI', 'Material UI', 'Storybook', 'AG Grid', 'Redux Toolkit', 'Zustand', 'TanStack Query', 'GraphQL', 'Micro-frontend'],
  },
  {
    title: 'AI Engineering',
    items: ['Python', 'LangChain', 'LangGraph', 'LangSmith', 'RAG', 'Agentic Workflows', 'Agentic design patterns', 'Orchestration', 'Prompt Engineering', 'Multi-hop RAG', 'Human-in-the-loop', 'OpenAI API', 'Gemini Vision', 'Pinecone', 'Weaviate', 'FAISS', 'RAGAS', 'openevals', 'AI security & compliance'],
  },
  {
    title: 'Platform & Delivery',
    items: ['AWS (Lambda, S3, CodePipeline)', 'Azure (Static Web Apps, Pipelines)', 'Docker', 'Kubernetes', 'Node.js', 'FastAPI', 'REST APIs', 'Git', 'CI/CD', 'GitHub Actions', 'Jenkins', 'SonarQube'],
  },
  {
    title: 'Design & Craft',
    items: ['Figma', 'Design Systems', 'WebSockets', 'Supabase', 'Claude Code', 'GitHub Copilot', 'Codex', 'Cursor'],
  },
  {
    title: 'Testing & Quality',
    items: ['Jest', 'Vitest', 'Cypress', 'Playwright'],
  },
];

export const education = [
  { title: 'B.Sc. Library & Information Science', place: 'Delta State University, Nigeria' },
  { title: 'Code Warrior White Belt', place: 'React Security — XSS, SQL injection prevention' },
];

export const marqueeItems = [
  'React', 'Next.js', 'TypeScript', 'LangGraph', 'RAG Pipelines', 'Agentic AI', 'Voice Interfaces', 'Design Systems', 'Three.js', 'WebSockets',
];
