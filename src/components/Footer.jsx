import { ArrowUp } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <p className="footer__copy">
          © {new Date().getFullYear()} {PROFILE.name}. Built with React &amp;
          Vite.
        </p>
        <a href="#top" className="footer__top">
          Back to top
          <ArrowUp size={15} />
        </a>
      </div>
    </footer>
  );
}
