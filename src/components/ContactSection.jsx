import { useState } from 'react';
import {
  Mail,
  Phone,
  Copy,
  Check,
  Github,
  Sparkles,
  Send,
  MapPin,
  ExternalLink,
} from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

export default function ContactSection() {
  const [copied, setCopied] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${PROFILE.email}`;
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent(
      `Portfolio Inquiry from ${formState.name || 'Visitor'}`
    );
    const body = encodeURIComponent(
      `Name: ${formState.name}\nEmail: ${formState.email}\n\n${formState.message}`
    );
    window.location.href = `mailto:${PROFILE.email}?subject=${subject}&body=${body}`;
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
  };

  return (
    <section id="contact" className="section section--alt">
      <div className="container">
        <div className="contact-grid">
          <div className="contact-info">
            <span className="section-eyebrow">Get In Touch</span>
            <h2 className="section-title">
              Let&apos;s build intelligent software together.
            </h2>
            <p className="section-desc">
              Available for Python backend engineering, AI/ML &amp; LLM system
              architecture, RAG solutions, and intelligent automation projects.
            </p>

            <div className="contact-cards">
              <div className="contact-item">
                <div className="contact-item__icon">
                  <Mail size={18} />
                </div>
                <div className="contact-item__body">
                  <span className="contact-item__label">Email</span>
                  <a
                    href={`mailto:${PROFILE.email}`}
                    className="contact-item__value"
                  >
                    {PROFILE.email}
                  </a>
                </div>
                <button
                  type="button"
                  className="btn btn--xs btn--surface"
                  onClick={handleCopyEmail}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>

              <div className="contact-item">
                <div className="contact-item__icon">
                  <Phone size={18} />
                </div>
                <div className="contact-item__body">
                  <span className="contact-item__label">Phone</span>
                  <div className="contact-phones">
                    {PROFILE.phones.map((phone) => (
                      <a
                        key={phone}
                        href={`tel:${phone.replace(/\s+/g, '')}`}
                        className="contact-item__value"
                      >
                        {phone}
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              <div className="contact-item">
                <div className="contact-item__icon">
                  <MapPin size={18} />
                </div>
                <div className="contact-item__body">
                  <span className="contact-item__label">Location</span>
                  <span className="contact-item__value">{PROFILE.location}</span>
                </div>
              </div>
            </div>

            <div className="contact-links">
              <a
                href={PROFILE.github}
                target="_blank"
                rel="noreferrer"
                className="social-pill"
              >
                <Github size={16} />
                GitHub (@VedhamaniprabakarA)
                <ExternalLink size={12} />
              </a>
              <a
                href={PROFILE.huggingface}
                target="_blank"
                rel="noreferrer"
                className="social-pill"
              >
                <Sparkles size={16} />
                Hugging Face (@vedhamani)
                <ExternalLink size={12} />
              </a>
            </div>
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
            <h3 className="contact-form__title">Send a Direct Message</h3>
            <p className="contact-form__hint">
              Opens your default email client pre-addressed to{' '}
              <code>{PROFILE.email}</code>.
            </p>

            <label className="field">
              <span>Your Name</span>
              <input
                type="text"
                required
                placeholder="Jane Doe"
                value={formState.name}
                onChange={(e) =>
                  setFormState({ ...formState, name: e.target.value })
                }
              />
            </label>

            <label className="field">
              <span>Your Email</span>
              <input
                type="email"
                required
                placeholder="jane@company.com"
                value={formState.email}
                onChange={(e) =>
                  setFormState({ ...formState, email: e.target.value })
                }
              />
            </label>

            <label className="field">
              <span>Project or Role Details</span>
              <textarea
                rows="4"
                required
                placeholder="Tell me about the AI system, backend, or engineering role..."
                value={formState.message}
                onChange={(e) =>
                  setFormState({ ...formState, message: e.target.value })
                }
              />
            </label>

            <button type="submit" className="btn btn--primary btn--full">
              <Send size={16} />
              {submitted ? 'Email Draft Opened!' : 'Compose Email'}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
