import { useState } from 'react';
import {
  Github,
  ExternalLink,
  Layers,
  Sparkles,
  ArrowUpRight,
} from 'lucide-react';
import { PROJECTS, PROJECT_CATEGORIES } from '../data/portfolioData';
import ProjectModal from './ProjectModal';

export default function ProjectsSection() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [activeProject, setActiveProject] = useState(null);

  const filtered =
    selectedCategory === 'All'
      ? PROJECTS
      : PROJECTS.filter(
          (p) =>
            p.category === selectedCategory ||
            p.tags?.includes(selectedCategory)
        );

  return (
    <section id="projects" className="section">
      <div className="container">
        <div className="section-header">
          <div>
            <span className="section-eyebrow">Selected Engineering Work</span>
            <h2 className="section-title">Featured Projects &amp; Systems</h2>
            <p className="section-desc">
              Agentic cybercrime investigation systems, autonomous mobile &amp;
              desktop AI agents, fine-tuned healthcare LLMs, QA pipelines, and
              full-stack time-series forecasting platforms.
            </p>
          </div>

          <div className="filter-bar" role="tablist" aria-label="Filter projects">
            {PROJECT_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={selectedCategory === category}
                className={`filter-pill ${
                  selectedCategory === category ? 'filter-pill--active' : ''
                }`}
                onClick={() => setSelectedCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="projects-grid">
          {filtered.map((project) => (
            <article
              key={project.id}
              className={`project-card project-card--${project.accent}`}
            >
              <div className="project-card__top">
                <div className="project-card__badges">
                  <span className="project-badge">{project.category}</span>
                  {project.featured && (
                    <span className="project-badge project-badge--featured">
                      <Sparkles size={11} />
                      Core Project
                    </span>
                  )}
                </div>
                <span className="project-year">{project.year}</span>
              </div>

              <h3 className="project-card__title">{project.title}</h3>
              <p className="project-card__subtitle">{project.subtitle}</p>
              <p className="project-card__summary">{project.summary}</p>

              <div className="project-metrics">
                {project.metrics.map((m) => (
                  <div key={m.label} className="project-metric">
                    <span className="project-metric__label">{m.label}</span>
                    <span className="project-metric__value">{m.value}</span>
                  </div>
                ))}
              </div>

              <div className="tag-list">
                {project.techStack.slice(0, 7).map((tech) => (
                  <span key={tech} className="tech-tag">
                    {tech}
                  </span>
                ))}
                {project.techStack.length > 7 && (
                  <span className="tech-tag tech-tag--more">
                    +{project.techStack.length - 7}
                  </span>
                )}
              </div>

              <div className="project-card__footer">
                <button
                  type="button"
                  className="btn btn--sm btn--surface"
                  onClick={() => setActiveProject(project)}
                >
                  <Layers size={15} />
                  Architecture
                </button>

                <div className="project-card__links">
                  {project.extraUrl && (
                    <a
                      href={project.extraUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="link-btn"
                    >
                      {project.extraLabel || 'Live'}
                      <ExternalLink size={14} />
                    </a>
                  )}
                  {project.repoUrl ? (
                    <a
                      href={project.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="link-btn link-btn--primary"
                    >
                      <Github size={15} />
                      Source
                      <ArrowUpRight size={14} />
                    </a>
                  ) : (
                    <span className="status-note">{project.status}</span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {activeProject && (
        <ProjectModal
          project={activeProject}
          onClose={() => setActiveProject(null)}
        />
      )}
    </section>
  );
}
