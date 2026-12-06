import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import {
  LOGICAL_PLACEMENTS,
  Menu,
  MenuItem,
  MenuList,
  MenuTrigger,
  toPhysicalPlacement,
  useBidiFloating,
  type Direction,
  type LogicalPlacement,
} from 'bidi-overlay-kit';
import { Keyboard } from 'lucide-react';
import { FileMenu, copy } from './Menus';

/* ------------------------------------------------------------------ */
/* Before / after                                                      */
/* ------------------------------------------------------------------ */

/** A deliberately naive menu: direction is fixed to LTR, like most overlay libraries behind a portal. */
function NaiveMenu() {
  const t = copy.fa;
  return (
    <Menu dir="ltr">
      <MenuTrigger className="btn">{t.trigger}</MenuTrigger>
      <MenuList className="bok-menu naive">
        <MenuItem>{t.new}</MenuItem>
        <MenuItem>{t.open}</MenuItem>
        <Menu dir="ltr">
          <MenuTrigger>{t.share}</MenuTrigger>
          <MenuList className="bok-menu naive">
            <MenuItem>{t.email}</MenuItem>
            <MenuItem>{t.link}</MenuItem>
          </MenuList>
        </Menu>
        <MenuItem>{t.exit} (۳ مورد، ۱۲٪)</MenuItem>
      </MenuList>
    </Menu>
  );
}

function KitMenu() {
  const t = copy.fa;
  return (
    <Menu>
      <MenuTrigger className="btn btn-primary">{t.trigger}</MenuTrigger>
      <MenuList>
        <MenuItem>{t.new}</MenuItem>
        <MenuItem>{t.open}</MenuItem>
        <Menu>
          <MenuTrigger>{t.share}</MenuTrigger>
          <MenuList>
            <MenuItem>{t.email}</MenuItem>
            <MenuItem>{t.link}</MenuItem>
          </MenuList>
        </Menu>
        <MenuItem>{t.exit} (۳ مورد، ۱۲٪)</MenuItem>
      </MenuList>
    </Menu>
  );
}

export function BeforeAfter() {
  return (
    <div className="compare">
      <figure className="compare-card bad">
        <figcaption>
          <span className="pill pill-bad">Typical overlay</span>
          <span className="muted">Takes its direction from the page or the portal</span>
        </figcaption>
        <div className="compare-stage" dir="rtl" lang="fa">
          <NaiveMenu />
        </div>
        <ul className="ticks">
          <li className="x">Lines up with the trigger's left edge</li>
          <li className="x">Submenu opens to the right, away from the reading direction</li>
          <li className="x">→ opens the submenu, ← closes it</li>
          <li className="x">The portaled list is LTR, so <bdi dir="rtl" lang="fa">(۳ مورد، ۱۲٪)</bdi> renders in the wrong order</li>
        </ul>
      </figure>
      <figure className="compare-card good">
        <figcaption>
          <span className="pill pill-good">Bidi Overlay Kit</span>
          <span className="muted">Takes its direction from each trigger</span>
        </figcaption>
        <div className="compare-stage" dir="rtl" lang="fa">
          <KitMenu />
        </div>
        <ul className="ticks">
          <li>Lines up with the logical start, the right edge</li>
          <li>Submenu cascades left, with the reading direction</li>
          <li>← opens the submenu, → closes it</li>
          <li>The list gets dir="rtl" from its trigger, so text renders correctly</li>
        </ul>
      </figure>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Placement compass                                                   */
/* ------------------------------------------------------------------ */

function CompassTag({
  reference,
  placement,
  dir,
  active,
  onHover,
}: {
  reference: HTMLElement | null;
  placement: LogicalPlacement;
  dir: Direction;
  active: boolean;
  onHover: (p: LogicalPlacement | null) => void;
}) {
  const f = useBidiFloating({ placement, flip: false, shift: false, fitViewport: false, offset: 8 });
  useEffect(() => {
    f.setReference(reference);
  }, [reference, f.setReference]);
  const side = placement.split('-').slice(0, 2).join('-');
  return (
    <div
      ref={f.setFloating}
      dir={dir}
      className={`compass-tag side-${side}${active ? ' active' : ''}`}
      style={{ ...f.floatingStyles, opacity: f.isPositioned ? 1 : 0 }}
      onMouseEnter={() => onHover(placement)}
      onMouseLeave={() => onHover(null)}
    >
      <code>{placement}</code>
      <small dir="ltr">{toPhysicalPlacement(placement, dir)}</small>
    </div>
  );
}

export function Compass() {
  const [dir, setDir] = useState<Direction>('rtl');
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const [hover, setHover] = useState<LogicalPlacement | null>(null);
  return (
    <div className="compass-card">
      <div className="compass-head">
        <div className="segmented" role="radiogroup" aria-label="Compass direction">
          {(['ltr', 'rtl'] as const).map((d) => (
            <button key={d} role="radio" aria-checked={dir === d} className={dir === d ? 'active' : undefined} onClick={() => setDir(d)}>
              {d.toUpperCase()}
            </button>
          ))}
        </div>
        <p className="muted small">
          {hover ? (
            <>
              <code>{hover}</code> in {dir.toUpperCase()} is <code>{toPhysicalPlacement(hover, dir)}</code>
            </>
          ) : (
            <>All 12 logical placements around one trigger. Flip the direction and watch the inline sides and the block alignments swap.</>
          )}
        </p>
      </div>
      <div className="compass-scroll">
        <div className="compass-stage" dir={dir}>
          <div ref={setTrigger} className={`compass-trigger${dir === 'rtl' ? ' is-rtl' : ''}`} lang={dir === 'rtl' ? 'fa' : 'en'}>
            <span className="compass-start">{dir === 'rtl' ? 'شروع' : 'start'}</span>
            <strong>{dir === 'rtl' ? 'دکمه' : 'Trigger'}</strong>
            <span className="compass-end">{dir === 'rtl' ? 'پایان' : 'end'}</span>
          </div>
          {LOGICAL_PLACEMENTS.map((p) => (
            <CompassTag key={p} reference={trigger} placement={p} dir={dir} active={hover === p} onHover={setHover} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Keyboard HUD                                                        */
/* ------------------------------------------------------------------ */

const KEY_GLYPH: Record<string, string> = {
  ArrowDown: '↓',
  ArrowUp: '↑',
  ArrowLeft: '←',
  ArrowRight: '→',
  Escape: 'Esc',
  Enter: 'Enter',
  ' ': 'Space',
  Tab: 'Tab',
  Home: 'Home',
  End: 'End',
};

function describe(event: KeyboardEvent<HTMLElement>): string | null {
  const target = event.target as HTMLElement;
  const dir = (target.closest('[dir]')?.getAttribute('dir') as Direction) ?? 'ltr';
  const inMenu = !!target.closest('[role="menu"]');
  const isSubTrigger = inMenu && target.getAttribute('aria-haspopup') === 'menu';
  const depth = Number(target.closest('[role="menu"]')?.getAttribute('data-depth') ?? '-1');
  const inlineEnd = dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
  const inlineStart = dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
  switch (event.key) {
    case 'ArrowDown':
      return inMenu ? 'next item' : 'open menu, focus first item';
    case 'ArrowUp':
      return inMenu ? 'previous item' : 'open menu, focus last item';
    case 'Home':
      return 'first item';
    case 'End':
      return 'last item';
    case 'Escape':
      return depth > 0 ? 'close this submenu only' : 'close menu, focus trigger';
    case 'Tab':
      return 'close everything, move to the next control';
    case 'Enter':
    case ' ':
      return isSubTrigger ? 'open submenu' : inMenu ? 'select item' : 'open menu';
    default:
      break;
  }
  if (event.key === inlineEnd) {
    return isSubTrigger ? `open submenu (inline-end in ${dir.toUpperCase()})` : 'nothing here (not a submenu)';
  }
  if (event.key === inlineStart) {
    return depth > 0 ? `close submenu (inline-start in ${dir.toUpperCase()})` : 'nothing at the root level';
  }
  if (event.key.length === 1) return `type-ahead “${event.key}”`;
  return null;
}

export function KeyboardLab() {
  const [log, setLog] = useState<Array<{ id: number; key: string; text: string; dir: string }>>([]);
  const id = useRef(0);
  const [last, setLast] = useState<string | null>(null);
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const text = describe(event);
    if (!text) return;
    const dir = (event.target as HTMLElement).closest('[dir]')?.getAttribute('dir') ?? 'ltr';
    const key = KEY_GLYPH[event.key] ?? event.key;
    setLast(key);
    setLog((l) => [{ id: id.current++, key, text, dir }, ...l].slice(0, 6));
  };
  return (
    <div className="lab" onKeyDownCapture={onKey}>
      <div className="lab-menus">
        <div dir="ltr" lang="en" className="lab-cell">
          <span className="pill">LTR</span>
          <FileMenu lang="en" />
        </div>
        <div dir="rtl" lang="fa" className="lab-cell">
          <span className="pill">RTL</span>
          <FileMenu lang="fa" />
        </div>
      </div>
      <div className="hud" aria-live="polite">
        <div className={`hud-key${last ? ' pulse' : ''}`} key={id.current}>
          {last ?? <Keyboard size={22} aria-hidden="true" />}
        </div>
        <ol className="hud-log">
          {log.length === 0 && <li className="muted">Focus a menu button and use the keyboard. Each key and what it did shows up here.</li>}
          {log.map((entry) => (
            <li key={entry.id}>
              <kbd>{entry.key}</kbd>
              <span>{entry.text}</span>
              <em>{entry.dir}</em>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Theming                                                             */
/* ------------------------------------------------------------------ */

const THEMES: Array<{ id: string; name: string; lang: 'en' | 'fa'; note: ReactNode }> = [
  { id: 'paper', name: 'Paper', lang: 'en', note: 'The bundled styles.css, as shipped' },
  { id: 'midnight', name: 'Midnight', lang: 'fa', note: 'Six custom properties changed' },
  { id: 'saffron', name: 'Saffron', lang: 'fa', note: 'Saffron accent, larger radius' },
  { id: 'mint', name: 'Mint', lang: 'fa', note: 'Compact, square, mono labels' },
];

export function Themes() {
  return (
    <div className="themes">
      {THEMES.map((t) => {
        const c = copy[t.lang];
        return (
          <div key={t.id} className={`theme-card theme-card-${t.id}`} dir={t.lang === 'en' ? 'ltr' : 'rtl'} lang={t.lang}>
            <div className="theme-meta" dir="ltr">
              <strong>{t.name}</strong>
              <span className="muted small">{t.note}</span>
            </div>
            <Menu>
              <MenuTrigger className={`btn theme-btn-${t.id}`}>{c.trigger}</MenuTrigger>
              <MenuList className={`bok-menu theme-${t.id}`}>
                <MenuItem>{c.new}</MenuItem>
                <MenuItem>{c.open}</MenuItem>
                <Menu>
                  <MenuTrigger>{c.share}</MenuTrigger>
                  <MenuList className={`bok-menu theme-${t.id}`}>
                    <MenuItem>{c.email}</MenuItem>
                    <MenuItem>{c.link}</MenuItem>
                  </MenuList>
                </Menu>
                <MenuItem disabled>{c.disabled}</MenuItem>
              </MenuList>
            </Menu>
          </div>
        );
      })}
    </div>
  );
}
