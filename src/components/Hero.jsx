import { useState } from 'react';
import {
  ArrowRight,
  Github,
  Mail,
  MapPin,
  Sparkles,
  Cpu,
  Layers,
  ExternalLink,
} from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

const RUNTIME_TABS = [
  {
    key: 'cybersakthi',
    label: 'CyberSakthi AI',
    command: 'uvicorn app.main:app --port 8000  # LangGraph + RAG',
    badge: '6 AI Agents',
    lines: [
      'ForensicsVault  -> Write-once SHA-256 + 5-role RBAC',
      'AgentGraph      -> Intake · Analysis · Corr · Time · Intel · Report',
      'GroundedRAG     -> all-MiniLM-L6-v2 (CPU) + ChromaDB cosine',
      'HITLApproval    -> LangGraph interrupt() + sealed report hash',
    ],
  },
  {
    key: 'jarvis-mobile',
    label: 'Jarvis Mobile',
    command: 'adb install Jarvis-AI-Agent.apk  # Android SDK 26-35',
    badge: 'Android Agent',
    lines: [
      'LlmRouter       -> 8 Cloud APIs + local/LAN Ollama models',
      'VoiceEngine     -> "Hey Jarvis" wake word + TTS replies',
      'OverlayUI       -> Floating bubble + live tap ripple feedback',
      'AppControl      -> AccessibilityService + Node.js ADB bridge',
    ],
  },
  {
    key: 'careminds',
    label: 'CareMinds-AI',
    command: 'python run_careminds.py --mode offline --rag csv',
    badge: '55,000+ Records',
    lines: [
      'BaseModel       -> TinyLLaMA 1.1B + LoRA (PEFT) weights',
      'ClinicalRAG     -> Pandas structured lookup (rag/csv_query.py)',
      'Capabilities    -> Patient lookup & offline medical Q&A',
      'ModelHub        -> vedhamani/CareMinds-AI (Hugging Face)',
    ],
  },
  {
    key: 'atm',
    label: 'ATM Forecast',
    command: 'django-admin runserver && npm start',
    badge: '4 ML Engines',
    lines: [
      'ForecastModels  -> Prophet · XGBoost · LSTM · SARIMAX',
      'BackendAPI      -> Django 5.1 + Django REST Framework',
      'DashboardUI     -> React 18 + Material UI + Chart.js',
      'Deployment      -> Dockerized multi-service pipeline',
    ],
  },
];

export default function Hero() {
  const [activeTab, setActiveTab] = useState(RUNTIME_TABS[0].key);
  const current =
    RUNTIME_TABS.find((t) => t.key === activeTab) || RUNTIME_TABS[0];

  return (
    <section id="top" className="hero">
      <div className="container hero__grid">
        <div className="hero__content">
          <div className="status-pill">
            <span className="status-pill__dot" />
            <span>{PROFILE.role}</span>
          </div>

          <h1 className="hero__title">
            Hi, I&apos;m <span className="text-gradient">{PROFILE.name}</span>.
            <br />
            <span className="hero__subtitle-line">{PROFILE.headline}</span>
          </h1>

          <p className="hero__summary">{PROFILE.summary}</p>

          <div className="hero__meta">
            <span className="meta-chip">
              <MapPin size={15} />
              {PROFILE.location}
            </span>
            <span className="meta-chip">
              <Cpu size={15} />
              LLMs · RAG · Agents · Django/FastAPI
            </span>
          </div>

          <div className="hero__ctas">
            <a href="#projects" className="btn btn--primary">
              Explore Projects
              <ArrowRight size={17} />
            </a>
            <a href="#contact" className="btn btn--ghost">
              <Mail size={17} />
              Contact Me
            </a>
          </div>

          <div className="hero__socials">
            <a
              href={PROFILE.github}
              target="_blank"
              rel="noreferrer"
              className="social-pill"
            >
              <Github size={16} />
              GitHub
              <ExternalLink size={12} />
            </a>
            <a
              href={PROFILE.huggingface}
              target="_blank"
              rel="noreferrer"
              className="social-pill"
            >
              <Sparkles size={16} />
              Hugging Face
              <ExternalLink size={12} />
            </a>
            <a href={`mailto:${PROFILE.email}`} className="social-pill">
              <Mail size={16} />
              {PROFILE.email}
            </a>
          </div>
        </div>

        <div className="hero__visual">
          <div className="terminal-card">
            <div className="terminal-card__header">
              <div className="terminal-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span className="terminal-card__title">
                <Layers size={13} />
                architecture-preview.sh
              </span>
              <span className="terminal-card__badge">{current.badge}</span>
            </div>

            <div className="terminal-tabs" role="tablist" aria-label="Project architecture preview">
              {RUNTIME_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={tab.key === activeTab}
                  className={`terminal-tab ${
                    tab.key === activeTab ? 'terminal-tab--active' : ''
                  }`}
                  onClick={() => setActiveTab(tab.key)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="terminal-card__body">
              <div className="terminal-cmd">
                <span className="terminal-cmd__prompt">$</span>
                <code>{current.command}</code>
              </div>

              <div className="terminal-lines">
                {current.lines.map((line) => {
                  const [key, val] = line.split('->');
                  return (
                    <div key={line} className="terminal-line">
                      <span className="terminal-line__key">{key.trim()}</span>
                      <span className="terminal-line__arrow">→</span>
                      <span className="terminal-line__val">{val.trim()}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container">
        <div className="stats-strip">
          {PROFILE.highlights.map((item) => (
            <div key={item.label} className="stat-item">
              <div className="stat-item__value">{item.value}</div>
              <div className="stat-item__label">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
