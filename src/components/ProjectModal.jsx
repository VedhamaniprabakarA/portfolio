import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Github, ExternalLink, ArrowRight, CheckCircle2 } from 'lucide-react';

export default function ProjectModal({ project, onClose }) {
  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return createPortal(
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-panel__header">
          <div>
            <span className="project-badge">{project.status}</span>
            <h3 id="modal-project-title" className="modal-panel__title">
              {project.title}
            </h3>
            <p className="modal-panel__subtitle">{project.subtitle}</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close architecture modal"
          >
            <X size={20} />
          </button>
        </div>

        <p className="modal-panel__desc">{project.summary}</p>

        <div className="modal-section">
          <h4 className="modal-section__title">System Pipeline &amp; Architecture</h4>
          <div className="pipeline-grid">
            {project.architecture.map((step, index) => (
              <div key={step.stage} className="pipeline-step">
                <div className="pipeline-step__num">
                  0{index + 1}
                  {index < project.architecture.length - 1 && (
                    <ArrowRight size={14} className="pipeline-step__arrow" />
                  )}
                </div>
                <div className="pipeline-step__stage">{step.stage}</div>
                <p className="pipeline-step__detail">{step.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="modal-section">
          <h4 className="modal-section__title">Verified Stack</h4>
          <div className="tag-list">
            {project.techStack.map((tech) => (
              <span key={tech} className="tech-tag">
                <CheckCircle2 size={12} />
                {tech}
              </span>
            ))}
          </div>
        </div>

        <div className="modal-panel__footer">
          {project.repoUrl && (
            <a
              href={project.repoUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn--primary btn--sm"
            >
              <Github size={16} />
              View GitHub Repository
            </a>
          )}
          {project.extraUrl && (
            <a
              href={project.extraUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn--ghost btn--sm"
            >
              {project.extraLabel || 'Open Link'}
              <ExternalLink size={15} />
            </a>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
