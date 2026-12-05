import { useEffect, useState, type ReactNode } from 'react';
import {
  LOGICAL_PLACEMENTS,
  Popover,
  PopoverContent,
  PopoverTrigger,
  toPhysicalPlacement,
  useBidiFloating,
  type Direction,
  type LogicalPlacement,
} from 'bidi-overlay-kit';
import { FileMenu, type Lang } from './Menus';
import { BeforeAfter, Compass, KeyboardLab, Themes } from './Showcase';

const REPO = 'https://github.com/afshinhaghighat/bidi-overlay-kit';
const NPM = 'https://www.npmjs.com/package/bidi-overlay-kit';

function useLastSelection() {
  const [last, setLast] = useState<string | null>(null);
  return [last, setLast] as const;
}

/** Shows the data-* attributes of the most recently opened root menu or popover. */
function useOpenOverlayInfo() {
  const [info, setInfo] = useState<{ dir: string; placement: string; physical: string } | null>(null);
  useEffect(() => {
    const read = () => {
      const el = Array.from(
        document.querySelectorAll<HTMLElement>('[role="menu"][data-placement], [role="dialog"][data-placement]'),
      ).pop();
      setInfo(
        el
          ? {
              dir: el.getAttribute('dir') ?? '',
              placement: el.getAttribute('data-placement') ?? '',
              physical: el.getAttribute('data-physical-placement') ?? '',
            }
          : null,
      );
    };
    const mo = new MutationObserver(read);
    mo.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-placement', 'dir'] });
    return () => mo.disconnect();
  }, []);
  return info;
}

function Section({ id, title, lead, children }: { id: string; title: string; lead: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className="section">
      <h2>
        <a href={`#${id}`}>{title}</a>
      </h2>
      <p className="lead">{lead}</p>
      {children}
    </section>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          role="radio"
          aria-checked={value === o.value}
          className={value === o.value ? 'active' : undefined}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Playground() {
  const [dir, setDir] = useState<Direction>('rtl');
  const [lang, setLang] = useState<Lang>('fa');
  const [placement, setPlacement] = useState<LogicalPlacement>('block-end-start');
  const [position, setPosition] = useState<'start' | 'center' | 'end'>('start');
  const [last, setLast] = useLastSelection();
  const info = useOpenOverlayInfo();

  return (
    <div className="playground">
      <div className="controls">
        <label>
          <span>Trigger direction</span>
          <Segmented
            label="Trigger direction"
            value={dir}
            onChange={(d) => {
              setDir(d);
              setLang(d === 'rtl' ? 'fa' : 'en');
            }}
            options={[
              { value: 'ltr', label: 'LTR' },
              { value: 'rtl', label: 'RTL' },
            ]}
          />
        </label>
        <label>
          <span>Language</span>
          <Segmented
            label="Language"
            value={lang}
            onChange={(l) => {
              setLang(l);
              setDir(l === 'en' ? 'ltr' : 'rtl');
            }}
            options={[
              { value: 'en', label: 'English' },
              { value: 'fa', label: 'فارسی' },
              { value: 'he', label: 'עברית' },
            ]}
          />
        </label>
        <label>
          <span>Trigger position</span>
          <Segmented
            label="Trigger position"
            value={position}
            onChange={setPosition}
            options={[
              { value: 'start', label: 'Inline start' },
              { value: 'center', label: 'Center' },
              { value: 'end', label: 'Inline end' },
            ]}
          />
        </label>
        <label>
          <span>Logical placement</span>
          <select value={placement} onChange={(e) => setPlacement(e.target.value as LogicalPlacement)}>
            {LOGICAL_PLACEMENTS.map((p) => (
              <option key={p} value={p}>
                {p} → {toPhysicalPlacement(p, dir)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className={`stage stage-${position}`} dir={dir} lang={lang}>
        <FileMenu lang={lang} placement={placement} onSelect={setLast} triggerClassName="btn btn-primary" />
      </div>

      <dl className="readout" aria-live="polite">
        <div>
          <dt>Requested</dt>
          <dd>
            <code>{placement}</code>
          </dd>
        </div>
        <div>
          <dt>Resolved (after flip)</dt>
          <dd>
            <code>{info ? `${info.placement} · ${info.physical} · dir=${info.dir}` : 'open the menu'}</code>
          </dd>
        </div>
        <div>
          <dt>Last selected</dt>
          <dd>{last ?? '—'}</dd>
        </div>
      </dl>
    </div>
  );
}

function MixedPage() {
  const [last, setLast] = useLastSelection();
  return (
    <div className="mixed">
      <article className="doc" dir="ltr" lang="en">
        <h3>Release notes, week 49</h3>
        <p>
          This English article embeds toolbars written in other directions. Each menu reads the direction of its own
          trigger, so the Persian and Hebrew menus open to their logical start and their submenus cascade to the left,
          while the English menu cascades to the right.
        </p>
        <div className="toolbar" dir="rtl" lang="fa">
          <span className="toolbar-label">نوار ابزار فارسی</span>
          <FileMenu lang="fa" onSelect={setLast} />
        </div>
        <div className="toolbar" dir="rtl" lang="he">
          <span className="toolbar-label">סרגל כלים בעברית</span>
          <FileMenu lang="he" onSelect={setLast} />
        </div>
        <div className="doc nested" dir="rtl" lang="fa">
          <p>
            این بند فارسی است و یک منوی انگلیسی در دل خود دارد. منوی انگلیسی همچنان از چپ به راست باز می‌شود.
          </p>
          <div className="toolbar" dir="ltr" lang="en">
            <span className="toolbar-label">English toolbar inside Persian text</span>
            <FileMenu lang="en" onSelect={setLast} />
          </div>
        </div>
      </article>
      <p className="hint">Last selected: {last ?? '—'}</p>
    </div>
  );
}

function ScrollFixtures() {
  const boxes: Array<{ lang: Lang; dir: Direction; title: string }> = [
    { lang: 'fa', dir: 'rtl', title: 'فارسی · RTL' },
    { lang: 'en', dir: 'ltr', title: 'English · LTR' },
    { lang: 'he', dir: 'rtl', title: 'עברית · RTL' },
  ];
  return (
    <div className="scroll-grid">
      {boxes.map((b) => (
        <div key={b.title} className="scroll-box" dir={b.dir} lang={b.lang} tabIndex={0} aria-label={`${b.title} scroll container`}>
          <div className="scroll-inner">
            <strong>{b.title}</strong>
            <p className="muted">Scroll this box or the page with a menu open. The menu follows its trigger.</p>
            <div className="spacer" />
            <FileMenu lang={b.lang} />
            <div className="spacer" />
            <div className="row-end">
              <FileMenu lang={b.lang} placement="block-start-end" />
            </div>
            <div className="spacer" />
          </div>
        </div>
      ))}
      <div className="scroll-box" dir="ltr" lang="en" tabIndex={0} aria-label="Mixed scroll container">
        <div className="scroll-inner">
          <strong>Mixed · LTR box, RTL row</strong>
          <p className="muted">An RTL row inside an LTR scroller.</p>
          <div className="spacer" />
          <div dir="rtl" lang="fa" className="rtl-row">
            <FileMenu lang="fa" />
            <span>ردیف راست‌به‌چپ</span>
          </div>
          <div className="spacer" />
        </div>
      </div>
    </div>
  );
}

function PopoverDemo() {
  return (
    <div className="popover-row">
      {(['en', 'fa'] as const).map((lang) => (
        <div key={lang} dir={lang === 'fa' ? 'rtl' : 'ltr'} lang={lang} className="popover-cell">
          <Popover placement="block-end-start">
            <PopoverTrigger className="btn">{lang === 'fa' ? 'جزئیات سفارش' : 'Order details'}</PopoverTrigger>
            <PopoverContent aria-label={lang === 'fa' ? 'جزئیات سفارش' : 'Order details'}>
              {lang === 'fa' ? (
                <>
                  <strong>سفارش #۱۲۰۴</strong>
                  <p className="muted">ارسال تا پنج‌شنبه. می‌توانید آدرس را تغییر دهید.</p>
                  <div className="popover-actions">
                    <button className="btn btn-small">تغییر آدرس</button>
                    <button className="btn btn-small">پیگیری</button>
                  </div>
                </>
              ) : (
                <>
                  <strong>Order #1204</strong>
                  <p className="muted">Ships by Thursday. You can still change the address.</p>
                  <div className="popover-actions">
                    <button className="btn btn-small">Change address</button>
                    <button className="btn btn-small">Track</button>
                  </div>
                </>
              )}
            </PopoverContent>
          </Popover>
        </div>
      ))}
    </div>
  );
}

function HookDemo() {
  const [open, setOpen] = useState(false);
  const f = useBidiFloating({ placement: 'inline-end', open, offset: 8 });
  return (
    <div className="hook-demo" dir="rtl" lang="fa">
      <button
        ref={f.setReference}
        className="btn"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-describedby={open ? 'hook-tip' : undefined}
      >
        راهنما
      </button>
      {open && (
        <div id="hook-tip" role="tooltip" ref={f.setFloating} dir={f.dir} className="tip" style={f.floatingStyles}>
          inline-end → <code>{f.physicalPlacement}</code>
        </div>
      )}
    </div>
  );
}

function ThemeToggle() {
  const [theme, setTheme] = useState<'light' | 'dark' | null>(() => {
    try {
      return (localStorage.getItem('bok-theme') as 'light' | 'dark' | null) ?? null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (theme) document.documentElement.setAttribute('data-theme', theme);
    else document.documentElement.removeAttribute('data-theme');
    try {
      if (theme) localStorage.setItem('bok-theme', theme);
    } catch {
      /* storage unavailable */
    }
  }, [theme]);
  const isDark =
    theme === 'dark' || (theme === null && typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches);
  return (
    <button className="icon-btn" aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(isDark ? 'light' : 'dark')}>
      {isDark ? (
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4.5" fill="currentColor" /><g stroke="currentColor" strokeWidth="2" strokeLinecap="round">{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <line key={a} x1="12" y1="2.5" x2="12" y2="4.5" transform={`rotate(${a} 12 12)`} />)}</g></svg>
      ) : (
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill="currentColor" /></svg>
      )}
    </button>
  );
}

function CopyInstall() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className="install"
      onClick={() => {
        navigator.clipboard?.writeText('npm install bidi-overlay-kit').then(
          () => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1400);
          },
          () => {},
        );
      }}
    >
      <span className="install-prompt">$</span> npm install bidi-overlay-kit
      <span className="install-copy">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true">
      <rect width="40" height="40" rx="10" fill="#1e3a8a" />
      <path d="M9 15h17l-4.5-4.5" stroke="#ffffff" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M31 25H14l4.5 4.5" stroke="#eab308" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const FEATURES: Array<{ icon: string; title: string; body: string }> = [
  { icon: '⇆', title: 'Logical placements', body: 'Twelve placements, such as block-end-start and inline-end, that mirror with direction the way CSS logical properties do.' },
  { icon: '◐', title: 'Direction per trigger', body: 'Read from each trigger’s computed direction, and updated live when a dir attribute changes anywhere up the tree.' },
  { icon: '⤢', title: 'Flip, shift and fit', body: 'Stays inside the viewport near either edge. Flips to the other side when space runs out and caps its height to what is left.' },
  { icon: '↻', title: 'Scroll and resize', body: 'Repositions on scroll in nested containers, on window resize and on layout shifts.' },
  { icon: '⌨', title: 'Mirrored keyboard', body: 'WAI-ARIA menu button with submenus. ← and → swap in RTL, Escape closes one level, Tab moves on cleanly.' },
  { icon: '⧉', title: 'Portal-safe', body: 'Rendered at the end of <body>, carrying the trigger’s dir with it, so Persian and Hebrew text renders correctly.' },
];

export function App() {
  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <a className="brand" href="#top">
            <Logo />
            <span>Bidi Overlay Kit</span>
          </a>
          <nav className="topnav" aria-label="Sections">
            <a href="#why">Why</a>
            <a href="#compass">Placements</a>
            <a href="#playground">Playground</a>
            <a href="#keyboard">Keyboard</a>
            <a href="#theming">Theming</a>
            <a href="#install">Install</a>
          </nav>
          <div className="topbar-actions">
            <a className="icon-btn" href={REPO} aria-label="GitHub repository">
              <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z" /></svg>
            </a>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="girih" aria-hidden="true" />
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">React · TypeScript · Floating UI</p>
            <h1>
              Overlays that read <span className="ltr-word">left&nbsp;to&nbsp;right</span>
              <br />
              and <span className="rtl-word" lang="fa">راست به چپ</span>.
            </h1>
            <p className="tagline">
              Menus and popovers that position and navigate correctly in RTL, LTR and mixed-direction pages. You write{' '}
              <code>block-end-start</code> once, and every trigger works out its own physical side.
            </p>
            <div className="hero-actions">
              <CopyInstall />
              <a className="btn btn-ghost" href={`${REPO}#readme`}>
                Read the docs
              </a>
            </div>
            <div className="hero-meta">
              <span>≈7 kB gzipped</span>
              <span>React 18 & 19</span>
              <span>ESM + CJS + types</span>
              <span>MIT</span>
            </div>
          </div>
          <div className="hero-art">
            <div className="window" dir="ltr" lang="en">
              <div className="window-bar">
                <i />
                <i />
                <i />
                <span>dir="ltr"</span>
              </div>
              <div className="window-body">
                <FileMenu lang="en" triggerClassName="btn btn-ltr" />
                <span className="window-hint">Opens right, → enters submenus</span>
              </div>
            </div>
            <div className="window rtl" dir="rtl" lang="fa">
              <div className="window-bar">
                <i />
                <i />
                <i />
                <span dir="ltr">dir="rtl"</span>
              </div>
              <div className="window-body">
                <FileMenu lang="fa" triggerClassName="btn btn-rtl" />
                <span className="window-hint">باز شدن به چپ، ← برای زیرمنو</span>
              </div>
            </div>
            <div className="window he" dir="rtl" lang="he">
              <div className="window-bar">
                <i />
                <i />
                <i />
                <span dir="ltr">dir="rtl" lang="he"</span>
              </div>
              <div className="window-body">
                <FileMenu lang="he" triggerClassName="btn btn-rtl" />
                <span className="window-hint">אותו קומפוננט, בעברית</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="wrap">
        <div className="features">
          {FEATURES.map((f) => (
            <div key={f.title} className="feature">
              <span className="feature-icon" aria-hidden="true">
                {f.icon}
              </span>
              <h3>{f.title}</h3>
              <p>{f.body}</p>
            </div>
          ))}
        </div>

        <Section
          id="why"
          title="Same menu, two libraries"
          lead="Both menus below sit in the same RTL container. Open each one, then try the arrow keys."
        >
          <BeforeAfter />
        </Section>

        <Section
          id="compass"
          title="The placement compass"
          lead="Block sides (above and below) mirror their alignment. Inline sides (beside) swap physical sides. Hover a tag to see how it maps."
        >
          <Compass />
        </Section>

        <Section
          id="playground"
          title="Playground"
          lead="Change the trigger's direction, move it to either edge and pick a logical placement. Near an edge the menu flips and shifts to stay inside the viewport, and the readout reports the result in logical terms."
        >
          <Playground />
        </Section>

        <Section
          id="mixed"
          title="Mixed-direction page"
          lead="Direction is derived per trigger, not per page. Menus are portaled to <body>, and each one copies its trigger's direction onto itself."
        >
          <MixedPage />
        </Section>

        <Section
          id="scroll"
          title="Scroll containers"
          lead="Persian, English, Hebrew and mixed fixtures inside overflow containers. Scroll with a menu open and it follows its trigger. Menus near the bottom flip upward."
        >
          <ScrollFixtures />
        </Section>

        <Section
          id="keyboard"
          title="Keyboard lab"
          lead="WAI-ARIA menu button pattern with mirrored horizontal arrows. Use the keyboard on either menu and the panel explains each key."
        >
          <KeyboardLab />
        </Section>

        <Section
          id="theming"
          title="Theming"
          lead="Unstyled by default. The optional stylesheet uses only logical properties and custom properties, so one set of rules covers both directions."
        >
          <Themes />
          <pre className="code">{`.theme-saffron {
  --bok-bg: #ffffff;
  --bok-highlight-bg: #eab308;
  --bok-highlight-fg: #1e1b4b;
  --bok-radius: 16px;
}
<MenuList className="bok-menu theme-saffron">…</MenuList>`}</pre>
        </Section>

        <Section
          id="popover"
          title="Popover"
          lead="A non-modal dialog with the same placement model. Tab moves through its content. Tabbing past the end closes it and continues after the trigger, and Escape returns focus to the trigger."
        >
          <PopoverDemo />
        </Section>

        <Section
          id="hook"
          title="Bring your own overlay"
          lead="useBidiFloating is the hook behind both components. Build tooltips, comboboxes or toolbars on the same model. Hover or focus the button."
        >
          <div className="split">
            <HookDemo />
            <pre className="code">{`const f = useBidiFloating({ placement: 'inline-end', open });

<button ref={f.setReference}>راهنما</button>
{open && (
  <div ref={f.setFloating} dir={f.dir} style={f.floatingStyles}>
    …
  </div>
)}`}</pre>
          </div>
        </Section>

        <Section id="install" title="Install" lead="React 18 or 19. Ships as ESM and CJS with TypeScript types. The only runtime dependency is Floating UI.">
          <pre className="code">{`npm install bidi-overlay-kit

import { Menu, MenuTrigger, MenuList, MenuItem } from 'bidi-overlay-kit';
import 'bidi-overlay-kit/styles.css'; // optional theme

<div dir="rtl">
  <Menu placement="block-end-start">
    <MenuTrigger>پرونده</MenuTrigger>
    <MenuList>
      <MenuItem onSelect={() => save()}>ذخیره</MenuItem>
      <Menu>
        <MenuTrigger>اشتراک‌گذاری</MenuTrigger>
        <MenuList>
          <MenuItem>ایمیل</MenuItem>
        </MenuList>
      </Menu>
    </MenuList>
  </Menu>
</div>`}</pre>
          <div className="doc-links">
            <a className="doc-link" href={`${REPO}#readme`}>
              <strong>README</strong>
              <span>Quickstart, how it works, keyboard model, limitations</span>
            </a>
            <a className="doc-link" href={`${REPO}/blob/main/docs/API.md`}>
              <strong>API reference</strong>
              <span>Every prop, the alignment table, portal and direction notes</span>
            </a>
            <a className="doc-link" href={`${REPO}/blob/main/CHANGELOG.md`}>
              <strong>Changelog</strong>
              <span>Release history</span>
            </a>
            <a className="doc-link" href="./fixtures.html">
              <strong>Acceptance fixtures</strong>
              <span>The page the browser test suite drives</span>
            </a>
          </div>
        </Section>
      </main>

      <footer className="footer">
        <div className="wrap footer-inner">
          <span>
            <Logo /> Bidi Overlay Kit
          </span>
          <span>
            MIT © <a href="https://afshin.dev">Afshin Haghighatnia</a> · <a href={REPO}>GitHub</a> · <a href={NPM}>npm</a>
          </span>
        </div>
      </footer>
    </>
  );
}
