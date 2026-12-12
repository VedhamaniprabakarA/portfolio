import { Briefcase, GraduationCap, Calendar, MapPin } from 'lucide-react';
import { EXPERIENCE, EDUCATION } from '../data/portfolioData';

export default function ExperienceSection() {
  return (
    <section id="experience" className="section section--alt">
      <div className="container">
        <div className="section-header section-header--stacked">
          <span className="section-eyebrow">Career &amp; Background</span>
          <h2 className="section-title">Experience &amp; Education</h2>
          <p className="section-desc">
            Shipping production AI/ML pipelines, GenAI chatbots, and automated
            QA tooling alongside scalable Django and FastAPI services.
          </p>
        </div>

        <div className="experience-layout">
          <div className="experience-list">
            {EXPERIENCE.map((job) => (
              <article key={job.company} className="experience-card">
                <div className="experience-card__header">
                  <div className="experience-card__icon">
                    <Briefcase size={20} />
                  </div>
                  <div>
                    <h3 className="experience-card__role">{job.role}</h3>
                    <div className="experience-card__company">{job.company}</div>
                  </div>
                  <div className="experience-card__meta">
                    <span className="meta-chip">
                      <Calendar size={14} />
                      {job.period}
                    </span>
                    <span className="meta-chip">
                      <MapPin size={14} />
                      {job.location}
                    </span>
                  </div>
                </div>

                <ul className="experience-bullets">
                  {job.highlights.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <aside className="education-card">
            <div className="experience-card__icon experience-card__icon--edu">
              <GraduationCap size={20} />
            </div>
            <span className="section-eyebrow">Education</span>
            <h3 className="education-card__degree">{EDUCATION.degree}</h3>
            <p className="education-card__school">{EDUCATION.institution}</p>
            <div className="meta-chip">
              <Calendar size={14} />
              {EDUCATION.period}
            </div>

            <div className="education-focus">
              <h4>Core Engineering Focus</h4>
              <ul>
                <li>LLaMA 3.2 &amp; TinyLLaMA Fine-Tuning (LoRA / PEFT)</li>
                <li>RAG Systems &amp; Structured Analytics</li>
                <li>Django / FastAPI Production REST APIs</li>
                <li>Playwright, Selenium &amp; n8n Automation</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
