import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sparkles, Sun, Moon, Compass, Trophy, Rocket } from 'lucide-react';

export default function Navbar() {
  const location = useLocation();
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    if (theme === 'light') {
      document.documentElement.classList.add('light-mode');
    } else {
      document.documentElement.classList.remove('light-mode');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">
          <div className="brand-badge">
            <Sparkles size={20} />
          </div>
          <span>HackEval</span>
        </Link>
        <div className="navbar-actions">
          <ul className="navbar-nav">
            <li>
              <Link to="/" className={isActive('/') ? 'active' : ''}>
                <Compass size={15} />
                <span>Home</span>
              </Link>
            </li>
            <li>
              <Link to="/hackathon" className={isActive('/hackathon') ? 'active' : ''}>
                <Trophy size={15} />
                <span>Hackathon</span>
              </Link>
            </li>
            <li>
              <Link to="/startup" className={isActive('/startup') ? 'active' : ''}>
                <Rocket size={15} />
                <span>Startup</span>
              </Link>
            </li>
          </ul>

          <button 
            onClick={() => setTheme(prev => prev === 'light' ? 'dark' : 'light')} 
            className="theme-toggle" 
            aria-label="Toggle theme"
          >
            {theme === 'light' ? (
              <Moon size={18} />
            ) : (
              <Sun size={18} />
            )}
          </button>
        </div>
      </div>
    </nav>
  );
}
