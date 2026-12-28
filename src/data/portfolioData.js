export const PROFILE = {
  name: 'Vedhamani Prabakar A',
  shortName: 'Vedhamani',
  initials: 'VP',
  role: 'Software Developer · Python & AI/ML Engineer',
  location: 'Chennai, India',
  experienceYears: '2.5+ Years',
  email: 'vedhamaniprabakar@gmail.com',
  phones: ['+91 9445779001', '+91 9344669128'],
  github: 'https://github.com/VedhamaniprabakarA',
  huggingface: 'https://huggingface.co/vedhamani',
  linkedin: '', // Add your LinkedIn URL here when ready
  headline:
    'Building autonomous AI agents, fine-tuned LLMs, and production Python backends.',
  summary:
    'Results-driven Software Developer with 2.5+ years of experience in AI/ML engineering, Python backend development, and test automation. Specialized in LLaMA 3.2 & TinyLLaMA fine-tuning, RAG architectures, Django/FastAPI REST APIs, and end-to-end Playwright automation.',
  highlights: [
    { value: '2.5+ Yrs', label: 'AI/ML & Python Production' },
    { value: '55,000+', label: 'Healthcare Records Modeled' },
    { value: '4 Models', label: 'Time-Series Forecasting Engine' },
    { value: '3 Platforms', label: 'Desktop · Web · Android Agents' },
  ],
};

export const PROJECT_CATEGORIES = [
  'All',
  'AI Agents',
  'LLMs & RAG',
  'ML & Forecasting',
  'Backend & APIs',
];

export const PROJECTS = [
  {
    id: 'cybersakthi-ai',
    featured: true,
    title: 'CyberSakthi AI',
    subtitle: 'Agentic AI-Powered Cybercrime Investigation Assistant',
    category: 'AI Agents',
    tags: ['AI Agents', 'LLMs & RAG', 'Backend & APIs'],
    year: '2026',
    status: 'TN Police Hackathon 2026 Prototype',
    accent: 'cyan',
    repoUrl: 'https://github.com/VedhamaniprabakarA/CyberSakthi-AI',
    summary:
      'An agentic AI cybercrime investigation platform for authorized investigators that intakes and SHA-256 verifies digital evidence, orchestrates 6 specialized LangGraph agents, queries SOPs via grounded RAG, and drafts reports gated by mandatory Human-in-the-Loop approval.',
    metrics: [
      { label: 'Agent Pipeline', value: '6 LangGraph Agents' },
      { label: 'AI Evaluation', value: 'F1 0.9877 · 22 Cases' },
      { label: 'Test Suite', value: '52 Pytest · 14/14 E2E' },
    ],
    techStack: [
      'Python',
      'FastAPI',
      'LangGraph',
      'ChromaDB',
      'Sentence Transformers',
      'Ollama (Qwen3)',
      'PostgreSQL 16',
      'React 19',
      'TypeScript',
      'Tailwind CSS',
      'Recharts',
      'Docker',
    ],
    architecture: [
      {
        stage: 'Immutable Forensics Vault',
        detail:
          'Write-once original evidence storage (originals/ vs extracted/) with intake SHA-256 hashing, integrity re-verification, tamper-blocked downloads, JWT + 5-role RBAC, and hash-chained append-only audit logs.',
      },
      {
        stage: '6-Agent LangGraph Orchestrator',
        detail:
          'Typed StateGraph chaining Intake, Analysis (IoC extraction separating observed facts vs inferred notes), Correlation (CONFIRMED vs POSSIBLE), UTC Timeline, local Threat Intelligence, and Report Generation with guardrail checks.',
      },
      {
        stage: 'Grounded RAG & HITL Gate',
        detail:
          'CPU-bound all-MiniLM-L6-v2 + ChromaDB cosine retrieval with post-LLM grounding validation, pausing at a non-bypassable LangGraph interrupt() checkpoint until investigator approval seals a SHA-256 report digest.',
      },
    ],
  },
  {
    id: 'jarvis-mobile-ai-agent',
    featured: true,
    title: 'Jarvis Mobile AI Agent',
    subtitle: 'Native Android Autonomous App-Control & Voice AI Agent',
    category: 'AI Agents',
    tags: ['AI Agents', 'Backend & APIs'],
    year: '2026',
    status: 'Standalone Android APK + ADB Server',
    accent: 'violet',
    repoUrl: 'https://github.com/VedhamaniprabakarA/Custom_Agent/tree/main/Mobile_app',
    summary:
      'A standalone Kotlin & Jetpack Compose Android AI automation agent (with a companion Node.js ADB server) that discovers installed apps, reads live UI screen trees, executes tap/type/swipe actions via AccessibilityService, and adds hands-free "Hey Jarvis" wake-word voice control with a floating overlay.',
    metrics: [
      { label: 'LLM Providers', value: '8 APIs + Ollama LAN' },
      { label: 'On-Device UI', value: 'Accessibility + Overlay' },
      { label: 'Voice Mode', value: 'Wake Word + TTS' },
    ],
    techStack: [
      'Kotlin',
      'Jetpack Compose',
      'Android AccessibilityService',
      'OverlayService',
      'SpeechRecognizer & TTS',
      'Node.js',
      'ADB',
      'Ollama',
      'OpenAI-Compatible APIs',
    ],
    architecture: [
      {
        stage: 'Multi-Provider Tool Router',
        detail:
          'LlmClient dispatches OpenAI, Groq, DeepSeek, OpenRouter, Mistral, Anthropic, Gemini, custom OpenAI-compatible endpoints, and LAN Ollama with typed tools (open_app, maps_directions, read_screen, tap, type_text, swipe, global_action).',
      },
      {
        stage: 'Voice & Overlay Interface',
        detail:
          'Foreground OverlayService renders a floating bubble, quick-action panel, and visual tap ripples over other apps, paired with VoiceAssistantManager for "Hey Jarvis" wake-word detection and spoken TTS responses.',
      },
      {
        stage: 'Accessibility & ADB Execution',
        detail:
          'Runs natively on Android (SDK 26–35) via JarvisAccessibilityService and PackageManager with confirmations on sensitive actions, or remotely over USB/Wireless ADB through the Node.js adb-agent server.',
      },
    ],
  },
  {
    id: 'jarvis-ai-agent',
    featured: true,
    title: 'Jarvis / VJ-AI Agent',
    subtitle: 'Cross-Platform Autonomous Desktop, Browser & Mobile AI Agent',
    category: 'AI Agents',
    tags: ['AI Agents', 'Backend & APIs'],
    year: '2026',
    status: 'Production Build (.exe & .apk)',
    accent: 'cyan',
    repoUrl: 'https://github.com/VedhamaniprabakarA/Custom_Agent',
    summary:
      'A multi-surface AI automation ecosystem spanning Windows desktop (PySide6 + Electron), Playwright browser control with visual pointer feedback, and Android device automation via ADB and a standalone Kotlin AccessibilityService APK.',
    metrics: [
      { label: 'LLM Providers', value: '8+ APIs + Ollama' },
      { label: 'Safety Gate', value: 'Human Approval Cards' },
      { label: 'Targets', value: 'Win .exe + Android .apk' },
    ],
    techStack: [
      'Python',
      'PySide6',
      'Electron',
      'Node.js',
      'Playwright',
      'Ollama',
      'OpenAI-Compatible APIs',
      'Kotlin',
      'Jetpack Compose',
      'ADB',
    ],
    architecture: [
      {
        stage: 'Model Router',
        detail:
          'Unified provider dispatch across local Ollama models and external APIs (OpenAI, Groq, DeepSeek, OpenRouter, Mistral, Anthropic, Gemini) with OS Keyring secret storage.',
      },
      {
        stage: 'Safety & Approval Layer',
        detail:
          'Every desktop or browser action (open_application, open_url, type_text, press_keys) surfaces an interactive approval card before execution.',
      },
      {
        stage: 'Execution Surfaces',
        detail:
          'Runs native Windows automation via PySide6/Electron + Playwright visual pointer, plus mobile control via Node.js ADB server or Kotlin AccessibilityService overlay.',
      },
    ],
  },
  {
    id: 'careminds-ai',
    featured: true,
    title: 'CareMinds-AI',
    subtitle: 'Offline Hybrid Medical LLM + Structured Clinical Analytics System',
    category: 'LLMs & RAG',
    tags: ['LLMs & RAG', 'ML & Forecasting'],
    year: '2026',
    status: 'Model Weights on Hugging Face',
    accent: 'emerald',
    repoUrl: 'https://github.com/VedhamaniprabakarA/CareMinds-AI',
    extraUrl: 'https://huggingface.co/vedhamani/CareMinds-AI',
    extraLabel: 'Hugging Face',
    summary:
      'An offline-capable healthcare AI assistant fine-tuned on 55,000+ clinical records, pairing a LoRA-tuned TinyLLaMA (1.1B) model with a Pandas/CSV structured query engine for instant patient lookup and natural-language analytics.',
    metrics: [
      { label: 'Training Dataset', value: '55,000+ Records' },
      { label: 'Fine-Tuning', value: 'LoRA (PEFT) 1.1B' },
      { label: 'Deployment', value: '100% Offline Inference' },
    ],
    techStack: [
      'Python',
      'PyTorch',
      'Hugging Face Transformers',
      'TinyLLaMA 1.1B',
      'LoRA / PEFT',
      'Pandas',
      'RAG Retrieval',
    ],
    architecture: [
      {
        stage: 'Domain Fine-Tuning',
        detail:
          'LoRA (r=4, alpha=8 on q_proj/v_proj) training pipeline formatting instruction-response clinical pairs into merged safetensors weights.',
      },
      {
        stage: 'Structured RAG Engine',
        detail:
          'Case-normalized Pandas analytics module (rag/csv_query.py) for filtering conditions, age ranges, hospitals, and exact patient record retrieval.',
      },
      {
        stage: 'Offline Inference',
        detail:
          'Runs locally on CPU or CUDA without external cloud APIs, preserving patient privacy while serving conversational and structured clinical queries.',
      },
    ],
  },
  {
    id: 'testing-agent',
    featured: true,
    title: 'AI-Driven Web Testing Agent',
    subtitle: 'Autonomous LLM + Playwright End-to-End QA & Site Crawler',
    category: 'AI Agents',
    tags: ['AI Agents', 'LLMs & RAG'],
    year: '2026',
    status: 'Local Qwen3 / Ollama Powered',
    accent: 'violet',
    repoUrl: 'https://github.com/VedhamaniprabakarA/Qwen_Testing_Agent',
    summary:
      'An autonomous QA engineering agent powered by local Qwen3/LLaMA models via LangChain & Ollama that crawls web apps, inspects live DOM trees, generates validated Playwright scripts, and executes end-to-end UI tests.',
    metrics: [
      { label: 'Local LLM', value: 'Qwen3 4B / Coder' },
      { label: 'DOM Extraction', value: 'CSS + XPath + ARIA' },
      { label: 'Workflows', value: 'Single Page & Full Site' },
    ],
    techStack: [
      'Python',
      'LangChain',
      'Ollama',
      'Qwen3 / LLaMA',
      'Playwright',
      'DOM Inspection',
      'Automated QA',
    ],
    architecture: [
      {
        stage: 'Intent & Route Classifier',
        detail:
          'Detects target URLs and classifies user prompts into single-page interactive testing or full same-origin site crawling.',
      },
      {
        stage: 'Live DOM & Snapshot Store',
        detail:
          'BrowserInspector extracts interactive elements (tags, roles, ARIA labels, CSS selectors, XPath) and saves visual inspection snapshots.',
      },
      {
        stage: 'Code Gen & Validation',
        detail:
          'Generates Playwright test cases from inspected DOM metadata, validates generated scripts, and executes non-destructive smoke & UI tests.',
      },
    ],
  },
  {
    id: 'atm-cash-forecasting',
    featured: true,
    title: 'ATM Cash Demand Forecasting',
    subtitle: 'Full-Stack Multi-Model Time-Series Replenishment Platform',
    category: 'ML & Forecasting',
    tags: ['ML & Forecasting', 'Backend & APIs'],
    year: '2025',
    status: 'Dockerized Full-Stack App',
    accent: 'amber',
    repoUrl: 'https://github.com/VedhamaniprabakarA/atm_cash_forecasting',
    summary:
      'A full-stack financial forecasting application built with Django REST Framework and React that benchmarks four distinct forecasting engines—Prophet, XGBoost, LSTM, and SARIMAX—to optimize ATM cash replenishment.',
    metrics: [
      { label: 'ML Engines', value: 'Prophet · XGBoost · LSTM · SARIMAX' },
      { label: 'Backend', value: 'Django 5.1 + DRF' },
      { label: 'Frontend', value: 'React 18 + MUI + Chart.js' },
    ],
    techStack: [
      'Python',
      'Django 5.1',
      'Django REST Framework',
      'Prophet',
      'XGBoost',
      'TensorFlow / Keras',
      'SARIMAX',
      'React 18',
      'Material UI',
      'Chart.js',
      'Docker',
    ],
    architecture: [
      {
        stage: 'Forecasting Ensemble',
        detail:
          'Modular Python model runners for Prophet seasonality modeling, XGBoost gradient boosting, Keras LSTM neural sequences, and SARIMAX statistical forecasting.',
      },
      {
        stage: 'Django REST API',
        detail:
          'Exposes dataset ingestion, RMSE evaluation metrics, model selection routing, and forecast series endpoints backed by SQLite/CSV pipelines.',
      },
      {
        stage: 'Interactive Analytics UI',
        detail:
          'React 18 + Material UI dashboard with Chart.js visualizations for comparing actual vs. predicted ATM cash demand.',
      },
    ],
  },
  {
    id: 'b2b-procurement-chatbot',
    featured: false,
    title: 'B2B E-Commerce Procurement Chatbot',
    subtitle: 'GenAI Customer Verification, Product Search & Bulk Quotation Engine',
    category: 'Backend & APIs',
    tags: ['LLMs & RAG', 'Backend & APIs'],
    year: '2025',
    status: 'Enterprise Architecture',
    accent: 'cyan',
    summary:
      'A standalone Python & FastAPI GenAI procurement assistant built with LangGraph and RAG to automate B2B customer verification, requirement extraction, real-time inventory checks, and bulk quotation workflows.',
    metrics: [
      { label: 'Orchestration', value: 'LangGraph State Flows' },
      { label: 'API Layer', value: 'FastAPI + PostgreSQL' },
      { label: 'Workflow', value: 'Search → Quote Automation' },
    ],
    techStack: [
      'Python',
      'FastAPI',
      'LangGraph',
      'RAG',
      'PostgreSQL',
      'REST APIs',
    ],
    architecture: [
      {
        stage: 'Verification & Intent Graph',
        detail:
          'LangGraph state machine validating B2B customer identity and extracting structured SKU, quantity, and delivery requirements.',
      },
      {
        stage: 'Inventory & Catalog RAG',
        detail:
          'Queries product catalog embeddings alongside real-time PostgreSQL stock availability APIs.',
      },
      {
        stage: 'Bulk Quotation Pipeline',
        detail:
          'Generates automated tiered bulk quotations via REST API integrations.',
      },
    ],
  },
  {
    id: 'whatsapp-auto-reply',
    featured: false,
    title: 'AI WhatsApp Auto-Reply Chatbot',
    subtitle: 'Real-Time NLP Conversational Support Integration',
    category: 'LLMs & RAG',
    tags: ['LLMs & RAG', 'AI Agents'],
    year: '2024',
    status: 'Production Support Automation',
    accent: 'emerald',
    summary:
      'An NLP-powered conversational support chatbot integrated directly with WhatsApp messaging workflows to handle real-time customer inquiries, intent routing, and automated support resolution.',
    metrics: [
      { label: 'Channel', value: 'WhatsApp Messaging' },
      { label: 'Engine', value: 'NLP Intent & Reply' },
      { label: 'Impact', value: '24/7 Instant Responses' },
    ],
    techStack: ['Python', 'NLP', 'LLaMA 3.2', 'n8n Automation', 'REST Webhooks'],
    architecture: [
      {
        stage: 'Webhook Listener',
        detail:
          'Receives incoming WhatsApp customer messages and normalizes session context.',
      },
      {
        stage: 'NLP Response Engine',
        detail:
          'Classifies customer intent and drafts context-aware replies via fine-tuned NLP/LLM pipelines.',
      },
      {
        stage: 'Automated Dispatch',
        detail:
          'Delivers instant responses and escalates edge cases through automated workflows.',
      },
    ],
  },
];

export const EXPERIENCE = [
  {
    company: 'Nerdshub (E) Pvt. Ltd.',
    location: 'Chennai, India',
    role: 'Software Developer',
    period: 'January 2024 – May 2026',
    highlights: [
      'Architected, developed, and deployed scalable AI/ML models integrated into Django-based REST APIs for production environments.',
      'Designed a GenAI-powered B2B e-commerce procurement chatbot architecture using Python and FastAPI for customer verification, intelligent product discovery, inventory checks, and automated bulk quotations.',
      'Built and deployed NLP chatbots using LLaMA 3.2 and Hugging Face Transformers combined with Retrieval-Augmented Generation (RAG) pipelines for high-accuracy responses.',
      'Fine-tuned transformer models on a healthcare dataset of 55,000+ records to build CareMinds-AI, a hybrid LLM and analytics system for rapid patient record lookup and automated query resolution.',
      'Engineered a custom LLaMA 3.2 model to auto-generate QA test scenarios and test cases, cutting manual QA authoring time and improving test coverage.',
      'Designed automated data preprocessing and ML pipelines using Python, Pandas, NumPy, TensorFlow, and PyTorch for predictive forecasting and analytics.',
    ],
  },
];

export const EDUCATION = {
  degree: 'Bachelor of Computer Applications (BCA)',
  institution: 'University of Madras',
  period: 'June 2020 – May 2023',
};

export const SKILL_GROUPS = [
  {
    title: 'AI, ML & LLMs',
    icon: 'brain',
    items: [
      'LLaMA 3.2 Fine-Tuning',
      'TinyLLaMA / LoRA (PEFT)',
      'RAG / ChromaDB',
      'Sentence Transformers',
      'Hugging Face Transformers',
      'PyTorch',
      'TensorFlow / Keras',
      'XGBoost & Prophet',
      'LSTM & SARIMAX',
      'NLP',
    ],
  },
  {
    title: 'Backend & Frameworks',
    icon: 'server',
    items: [
      'Python',
      'Django & DRF',
      'FastAPI',
      'TypeScript',
      'REST APIs',
      'LangGraph',
      'LangChain',
      'React',
      'Kotlin / Jetpack Compose',
      'PySide6 / Electron',
    ],
  },
  {
    title: 'Automation & Testing',
    icon: 'bot',
    items: [
      'Playwright',
      'Selenium',
      'n8n Workflow Automation',
      'ADB / Android Accessibility',
      'Agile SDLC',
      'STLC',
    ],
  },
  {
    title: 'Data, Infra & Tools',
    icon: 'database',
    items: [
      'Pandas & NumPy',
      'Matplotlib & Seaborn',
      'Time-Series Forecasting',
      'PostgreSQL & MongoDB',
      'Ollama',
      'Docker',
      'Git & GitHub',
      'Google Colab & VS Code',
    ],
  },
];
