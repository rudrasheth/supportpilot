import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { saveTheme } from '../../lib/theme.js';
import { Button } from '../Button/Button.jsx';

/** Day desk ↔ Night shift. The initial theme is applied in main.jsx before the first paint. */
export function ThemeToggle() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme ?? 'light');
  const next = theme === 'dark' ? 'light' : 'dark';

  function toggle() {
    saveTheme(next);
    setTheme(next);
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      icon={theme === 'dark' ? Sun : Moon}
      onClick={toggle}
      aria-label={`Switch to ${next === 'dark' ? 'night shift (dark)' : 'day desk (light)'} theme`}
    >
      {theme === 'dark' ? 'Day desk' : 'Night shift'}
    </Button>
  );
}
