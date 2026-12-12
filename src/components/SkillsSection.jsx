import { BrainCircuit, Server, Bot, Database } from 'lucide-react';
import { SKILL_GROUPS } from '../data/portfolioData';

const ICON_MAP = {
  brain: BrainCircuit,
  server: Server,
  bot: Bot,
  database: Database,
};

export default function SkillsSection() {
  return (
    <section id="skills" className="section">
      <div className="container">
        <div className="section-header section-header--stacked">
          <span className="section-eyebrow">Technical Stack</span>
          <h2 className="section-title">Skills &amp; Engineering Toolbox</h2>
          <p className="section-desc">
            End-to-end capabilities spanning model training, RAG retrieval,
            backend API engineering, and browser/mobile automation.
          </p>
        </div>

        <div className="skills-grid">
          {SKILL_GROUPS.map((group) => {
            const Icon = ICON_MAP[group.icon] || BrainCircuit;
            return (
              <div key={group.title} className="skill-card">
                <div className="skill-card__header">
                  <div className="skill-card__icon">
                    <Icon size={19} />
                  </div>
                  <h3 className="skill-card__title">{group.title}</h3>
                </div>
                <div className="skill-chips">
                  {group.items.map((skill) => (
                    <span key={skill} className="skill-chip">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
