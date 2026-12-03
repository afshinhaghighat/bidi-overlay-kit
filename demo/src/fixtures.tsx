/**
 * Acceptance fixtures. `scripts/acceptance.mjs` drives this page in a real
 * browser and measures geometry; it is also linked from the demo footer so
 * anyone can reproduce the checks by hand.
 */
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import 'bidi-overlay-kit/styles.css';
import './fixtures.css';
import type { Direction } from 'bidi-overlay-kit';
import { FileMenu } from './Menus';

function Fixtures() {
  const [dir, setDir] = useState<Direction>('ltr');
  return (
    <main>
      <h1>Acceptance fixtures</h1>

      <section>
        <h2>1. RTL trigger at its logical start edge (right edge of the viewport)</h2>
        <div className="edge-row" dir="rtl" lang="fa">
          <FileMenu lang="fa" testId="rtl-start" />
        </div>
      </section>

      <section>
        <h2>2. RTL trigger at its logical end edge (left edge of the viewport)</h2>
        <div className="edge-row edge-row-end" dir="rtl" lang="fa">
          <FileMenu lang="fa" testId="rtl-end" />
        </div>
      </section>

      <section>
        <h2>3. Trigger whose direction toggles between LTR and RTL</h2>
        <button data-testid="toggle-dir" onClick={() => setDir((d) => (d === 'ltr' ? 'rtl' : 'ltr'))}>
          Toggle direction (now {dir})
        </button>
        <div className="center-row" dir={dir} data-testid="toggle-container">
          <FileMenu lang={dir === 'rtl' ? 'fa' : 'en'} testId="toggle" />
        </div>
      </section>

      <section>
        <h2>4. Persian menu inside a scroll container</h2>
        <div className="scroller" dir="rtl" lang="fa" data-testid="scroller">
          <div className="tall">
            <div className="pad" />
            <FileMenu lang="fa" testId="scroll" />
            <div className="pad" />
          </div>
        </div>
        <button data-testid="after-scroller">Next control</button>
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Fixtures />
  </StrictMode>,
);
