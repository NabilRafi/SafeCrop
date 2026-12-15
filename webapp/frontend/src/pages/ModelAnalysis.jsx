import { useTitle } from '../lib/useTitle.js';

// Model Analysis: how well three methods name the disease on our test images (research repo NabilRafi/SafeCrop).
// Numbers are fixed results from the 5-fold experiments, not live data from this app.
// Test images: 7 diseases, 210 photos per level (85 info-rich, 125 info-scarce); black gram is not in these runs.

const HEATMAPS = [
  {
    title: 'CLIP photo database',
    sub: 'Frozen CLIP, the 5 most similar clean photos vote',
    cells: {
      rich: { l3: [41, 85], l0: [85, 85] },
      scarce: { l3: [43, 125], l0: [125, 125] },
    },
    gap: 'Info gap at L3 (A − B): +13.8 points (Fisher p = 0.062)',
  },
  {
    title: 'Gemini + reference photos',
    sub: "Gemini 3.5 Flash-Lite with the database's 5 photos + descriptions",
    cells: {
      rich: { l3: [41, 85], l0: [85, 85] },
      scarce: { l3: [58, 125], l0: [125, 125] },
    },
    gap: 'Info gap at L3 (A − B): +1.8 points (Fisher p = 0.89)',
  },
  {
    title: 'E4: fine-tuned CLIP + noisy copies',
    sub: 'The model the SafeCrop app uses (5 folds, out of fold)',
    cells: {
      rich: { l3: [83, 85], l0: [85, 85] },
      scarce: { l3: [121, 125], l0: [125, 125] },
    },
    gap: 'Info gap at L3 (A − B): +0.8 points (Fisher p = 1.0)',
  },
];

const ROWS = [
  { key: 'rich', name: 'Info-rich', group: '(group A)', crops: 'potato, apple, rice' },
  { key: 'scarce', name: 'Info-scarce', group: '(group B)', crops: 'pear, grape, jute ×2' },
];

const BARS = [
  { name: 'CLIP photo database', right: 84 },
  { name: 'Gemini + reference photos', right: 99 },
  { name: "E4 (fine-tuned CLIP, the app's model)", right: 204 },
];

// Brackets between two bars: images only one of the two methods got right (McNemar exact test).
const BRACKETS = [
  { from: 0, to: 1, y: 71, legs: [58, 65], top: '+7.1 points', bottom: '18 vs 3 images, p = 0.002' },
  { from: 1, to: 2, y: 122, legs: [92, 116], top: '+50.0 points', bottom: '106 vs 1 images, p < 0.001' },
];

const TOTAL = 210;
const SCALE_TOP = 140; // the plot's top edge in "percent" units, leaving room for labels and brackets

const pct = (right, total) => (100 * right) / total;
const fmt = (v) => (v === 100 ? '100%' : `${v.toFixed(1)}%`);
const y = (v) => `${(100 * v) / SCALE_TOP}%`; // height from the bottom of the plot
const x = (i) => `${(100 * (i + 0.5)) / BARS.length}%`; // middle of bar i

function shade(v) {
  if (v >= 90) return 'cell-high';
  if (v >= 45) return 'cell-mid';
  return 'cell-low';
}

export default function ModelAnalysis() {
  useTitle('Model Analysis');
  return (
    <main className="page">
      <header className="page-head">
        <h1 className="page-title">Model Analysis</h1>
        <p className="page-sub">
          How often each method names the right disease on our test images: clean photos (L0) and very noisy photos
          (L3), for info-rich and info-scarce diseases.
        </p>
      </header>

      <div className="analysis">
        {HEATMAPS.map((h) => (
          <Heatmap key={h.title} {...h} />
        ))}

        <p className="analysis-note">
          Test images: 7 diseases, 210 photos per level (85 info-rich, 125 info-scarce), 5 noise types; black gram is
          not in these runs. L0 = 100% is partly photo-style matching (each disease comes from one photo source).
        </p>

        <Comparison />
      </div>
    </main>
  );
}

function Heatmap({ title, sub, cells, gap }) {
  return (
    <section className="card heat-card" aria-label={title}>
      <h2 className="card-title">{title}</h2>
      <p className="heat-sub">{sub}</p>

      <div className="heat">
        <p className="heat-axis-y">Info-richness of the disease</p>
        <div className="heat-grid">
          {ROWS.map((r) => (
            <div key={r.key} className="heat-row">
              <p className="heat-row-name">
                <strong>{r.name}</strong>
                <span>{r.group}</span>
                <small>{r.crops}</small>
              </p>
              {['l3', 'l0'].map((lvl) => {
                const [right, total] = cells[r.key][lvl];
                const v = pct(right, total);
                return (
                  <div key={lvl} className={`heat-cell ${shade(v)}`}>
                    <strong>{fmt(v)}</strong>
                    <span>
                      {right} / {total} images
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="heat-row heat-x">
          <span />
          <span>L3 · very noisy</span>
          <span>L0 · clean</span>
        </div>
        <p className="heat-axis-x">Image clarity (less noise to the right)</p>
      </div>

      <p className="heat-gap">{gap}</p>
    </section>
  );
}

function Comparison() {
  return (
    <section className="card bars-card" aria-label="Accuracy at L3 compared">
      <h2 className="card-title">Accuracy at L3: E4 is 50 points ahead of the next method</h2>
      <p className="heat-sub">
        Same 210 very noisy test images (7 diseases, 5 noise types). Brackets: images only one method got right
        (McNemar exact test).
      </p>

      <div className="bars">
        <div className="bars-ticks" aria-hidden="true">
          {[0, 25, 50, 75, 100].map((t) => (
            <span key={t} style={{ bottom: y(t) }}>
              {t}%
            </span>
          ))}
        </div>

        <div className="bars-plot">
          {[0, 25, 50, 75, 100].map((t) => (
            <span key={t} className="bars-grid" style={{ bottom: y(t) }} />
          ))}

          {BARS.map((b, i) => {
            const v = pct(b.right, TOTAL);
            return (
              <div key={b.name} className="bar-slot" style={{ left: `${(100 * i) / BARS.length}%` }}>
                <span className="bar-value" style={{ bottom: `calc(${y(v)} + 4px)` }}>
                  {fmt(v)}
                </span>
                <span className="bar" style={{ height: y(v) }}>
                  <span className="bar-count">
                    {b.right} / {TOTAL}
                  </span>
                </span>
              </div>
            );
          })}

          {BRACKETS.map((k) => (
            <div key={k.top} aria-hidden="true">
              <span className="bracket-h" style={{ left: x(k.from), right: `calc(100% - ${x(k.to)})`, bottom: y(k.y) }} />
              <span className="bracket-v" style={{ left: x(k.from), bottom: y(k.legs[0]), height: y(k.y - k.legs[0]) }} />
              <span className="bracket-v" style={{ left: x(k.to), bottom: y(k.legs[1]), height: y(k.y - k.legs[1]) }} />
              <span
                className="bracket-text"
                style={{ left: `calc((${x(k.from)} + ${x(k.to)}) / 2)`, bottom: `calc(${y(k.y)} + 4px)` }}
              >
                {k.top}
                <br />
                {k.bottom}
              </span>
            </div>
          ))}
        </div>

        <div className="bars-names">
          {BARS.map((b) => (
            <span key={b.name}>{b.name}</span>
          ))}
        </div>
      </div>

      <ul className="sr-only">
        <li>CLIP photo database: 40.0% (84 of 210).</li>
        <li>Gemini + reference photos: 47.1% (99 of 210); 18 vs 3 images over CLIP, p = 0.002.</li>
        <li>E4: 97.1% (204 of 210); 106 vs 1 images over Gemini + references, p &lt; 0.001.</li>
      </ul>

      <p className="heat-gap bars-foot">
        E4 vs CLIP photo database: 121 vs 1 images, p &lt; 0.001 (+57.1 points). E4 answers are out of fold (5 folds by
        photo).
      </p>
    </section>
  );
}
