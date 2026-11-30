/* ============================================
   TrendChart — enquiries per day, last 14 days
   --------------------------------------------
   <TrendChart data={[{ date, count }, …]} />

   One series, so one colour (terracotta-500, 4.0:1 on the paper card) and
   no legend: the card's title names it. Square bars — the IN-ARCH shape —
   at most 24 px wide, grown from one baseline; a day with no enquiries
   draws no bar. Hairline gridlines at clean integer ticks, tick and axis
   labels in the ink colours, never the series colour.

   Drawn in real pixels: the SVG is measured to its box (ResizeObserver),
   so text stays 11–12 px and the geometry exact at every size. The box
   grows with its card (at least 184 px tall), so beside the taller status
   breakdown the chart fills the card instead of leaving a gap.

   Reading the values:
   - each bar keeps a <title> ("23 Nov: 3 enquiries") — the native tooltip,
     and what scripts/qa/admin-walk.js reads (exactly one <rect> per day);
   - pointer: the day under the pointer lifts (terracotta-700) and a
     tooltip shows its date and count — the whole column is the target;
   - keyboard: the chart takes focus; ← → move between days, Home / End
     jump to the ends, Escape hides the tooltip; a polite live region says
     the day aloud;
   - a visually hidden table lists every day (the chart's table view).
   ============================================ */

import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import styles from './TrendChart.module.css';

const MIN_HEIGHT = 184;
const PAD = { top: 14, right: 4, bottom: 30, left: 30 };
const MAX_BAR = 24;

const shortDate = (iso) => new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
const longDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
const countText = (n) => `${n} ${n === 1 ? 'enquiry' : 'enquiries'}`;

/** Clean integer ticks: at most five, from 0 to a round top above `max`. */
export const niceScale = (max) => {
  if (!max || max <= 0) return { top: 4, ticks: [0, 2, 4] };
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  const step = steps.find((s) => Math.ceil(max / s) <= 4) || Math.ceil(max / 4);
  const top = Math.ceil(max / step) * step;
  const ticks = [];
  for (let t = 0; t <= top; t += step) ticks.push(t);
  return { top, ticks };
};

const useBoxSize = (ref, fallback) => {
  const [size, setSize] = useState(fallback);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => {
      const box = el.getBoundingClientRect();
      const width = Math.floor(box.width);
      const height = Math.max(MIN_HEIGHT, Math.floor(box.height));
      if (width > 0) {
        setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
      }
    };
    measure();
    if (typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
};

const TrendChart = ({ data = [] }) => {
  const boxRef = useRef(null);
  const { width, height } = useBoxSize(boxRef, { width: 560, height: MIN_HEIGHT });
  const [active, setActive] = useState(null);

  const n = data.length || 1;
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = height - PAD.top - PAD.bottom;
  const slot = plotW / n;
  const barW = Math.max(4, Math.min(MAX_BAR, slot * 0.56));
  const max = data.reduce((m, d) => Math.max(m, d.count), 0);
  const { top, ticks } = niceScale(max);
  const yOf = (v) => PAD.top + plotH - (v / top) * plotH;
  const centreOf = (i) => PAD.left + i * slot + slot / 2;
  const last = data.length - 1;

  const pickAt = useCallback(
    (clientX) => {
      const box = boxRef.current;
      if (!box || !data.length) return;
      const x = clientX - box.getBoundingClientRect().left - PAD.left;
      const i = Math.min(last, Math.max(0, Math.floor(x / slot)));
      setActive(i);
    },
    [data.length, last, slot]
  );

  const onKeyDown = (event) => {
    if (!data.length) return;
    const current = active === null ? last : active;
    let next = null;
    if (event.key === 'ArrowLeft') next = Math.max(0, current - 1);
    else if (event.key === 'ArrowRight') next = Math.min(last, current + 1);
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = last;
    else if (event.key === 'Escape') {
      setActive(null);
      return;
    }
    if (next === null) return;
    event.preventDefault();
    setActive(next);
  };

  const day = active !== null ? data[active] : null;
  const axisDays = data.length ? [0, Math.floor(last / 2), last] : [];

  return (
    <div className={styles.chart}>
      <div
        ref={boxRef}
        className={styles.box}
        tabIndex={data.length ? 0 : -1}
        role="group"
        aria-label="Daily enquiries. Use the left and right arrow keys to read each day."
        onPointerMove={(e) => pickAt(e.clientX)}
        onPointerDown={(e) => pickAt(e.clientX)}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive((a) => (a === null ? last : a))}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
      >
        <svg
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className={styles.svg}
          role="img"
          aria-label="Enquiries received over the last 14 days"
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={yOf(t)}
                y2={yOf(t)}
                className={t === 0 ? styles.baseline : styles.grid}
              />
              <text x={PAD.left - 10} y={yOf(t)} className={styles.tick} textAnchor="end" dominantBaseline="central">
                {t}
              </text>
            </g>
          ))}

          {data.map((d, i) => {
            const h = (d.count / top) * plotH;
            return (
              <rect
                key={d.date}
                x={PAD.left + i * slot + (slot - barW) / 2}
                y={PAD.top + plotH - h}
                width={barW}
                height={h}
                className={i === active ? styles.barActive : styles.bar}
              >
                <title>{`${shortDate(d.date)}: ${countText(d.count)}`}</title>
              </rect>
            );
          })}

          {active !== null && (
            <line
              x1={centreOf(active)}
              x2={centreOf(active)}
              y1={PAD.top}
              y2={PAD.top + plotH}
              className={styles.cursor}
            />
          )}

          {axisDays.map((i, k) => (
            <text
              key={`${i}-${k}`}
              x={k === 0 ? PAD.left : k === axisDays.length - 1 ? width - PAD.right : centreOf(i)}
              y={height - 8}
              className={styles.axis}
              textAnchor={k === 0 ? 'start' : k === axisDays.length - 1 ? 'end' : 'middle'}
            >
              {i === last ? 'Today' : shortDate(data[i].date)}
            </text>
          ))}
        </svg>

        {day && (
          <div
            className={styles.tooltip}
            style={{
              left: Math.min(Math.max(centreOf(active), 70), width - 70),
              top: Math.max(yOf(day.count) - 8, PAD.top + 22),
            }}
            aria-hidden="true"
          >
            <span className={styles.tipValue}>{day.count}</span>
            <span className={styles.tipLabel}>{active === last ? 'Today' : longDate(day.date)}</span>
          </div>
        )}
      </div>

      <p className="ia-visually-hidden" aria-live="polite">
        {day ? `${longDate(day.date)}: ${countText(day.count)}` : ''}
      </p>

      <table className="ia-visually-hidden">
        <caption>Enquiries received per day, last 14 days</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Enquiries</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <th scope="row">{longDate(d.date)}</th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default TrendChart;
