import { useQuery } from '@tanstack/react-query';
import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useMatch } from 'react-router-dom';
import { botsApi } from '../../api/resources.js';
import { Button, LiveDot } from '../../components/index.js';
import { ThemeToggle } from '../../components/ThemeToggle/ThemeToggle.jsx';
import { cx } from '../../lib/cx.js';
import { queryKeys } from '../../lib/queryKeys.js';
import { useLogout, useSession } from '../../hooks/useSession.js';
import { BOT_SECTIONS } from './botSections.js';
import styles from './AppLayout.module.css';

function BotNav({ botId }) {
  const { data: bot } = useQuery({
    queryKey: queryKeys.bot(botId),
    queryFn: () => botsApi.get(botId),
  });

  return (
    <nav aria-label="Bot sections" className={styles.botNav}>
      <p className={styles.botName}>
        <LiveDot /> {bot?.name ?? '…'}
      </p>
      <ol className={styles.sections}>
        {BOT_SECTIONS.map((section) => (
          <li key={section.path}>
            <NavLink
              to={`/bots/${botId}${section.path && `/${section.path}`}`}
              end={section.path === ''}
              className={({ isActive }) => cx(styles.sectionLink, isActive && styles.active)}
            >
              <span className={styles.sectionNumber}>
                {String(section.number).padStart(2, '0')}
              </span>
              {section.label}
            </NavLink>
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Signed-in frame: left sidebar (collapses behind a menu button on small screens) + content. */
export function AppLayout() {
  const { data: user } = useSession();
  const logout = useLogout();
  const botMatch = useMatch('/bots/:botId/*');
  const botId = botMatch?.params.botId;
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const mainRef = useRef(null);
  const isFirstRender = useRef(true);

  // Navigating closes the mobile menu and moves focus to the new page, so keyboard and
  // screen-reader users start at its content instead of wherever the old page left them.
  useEffect(() => {
    setMenuOpen(false);
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [location.pathname]);

  return (
    <div className={styles.shell}>
      <a href="#main" className={styles.skipLink}>
        Skip to content
      </a>
      <header className={styles.mobileBar}>
        <Link to="/bots" className={styles.brand}>
          SupportPilot
        </Link>
        <Button
          variant="ghost"
          size="sm"
          icon={menuOpen ? X : Menu}
          aria-expanded={menuOpen}
          aria-controls="sidebar"
          onClick={() => setMenuOpen((open) => !open)}
        >
          Menu
        </Button>
      </header>

      <aside id="sidebar" className={cx(styles.sidebar, menuOpen && styles.open)}>
        <Link to="/bots" className={cx(styles.brand, styles.sidebarBrand)}>
          SupportPilot
        </Link>
        <NavLink
          to="/bots"
          end
          className={({ isActive }) => cx(styles.sectionLink, isActive && styles.active)}
        >
          All bots
        </NavLink>

        {botId && <BotNav botId={botId} />}

        <div className={styles.footer}>
          <p className={styles.user}>{user?.email}</p>
          <NavLink
            to="/account"
            className={({ isActive }) => cx(styles.sectionLink, isActive && styles.active)}
          >
            Account
          </NavLink>
          <ThemeToggle />
          <Button variant="ghost" size="sm" onClick={() => logout.mutate()}>
            Log out
          </Button>
        </div>
      </aside>

      <main className={styles.main} id="main" ref={mainRef} tabIndex={-1}>
        <div className={styles.content}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
