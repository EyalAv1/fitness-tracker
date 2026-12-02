import { useEffect, useRef, useState } from "react";

/** Track the rendered width so SVG text stays at its real pixel size. */
function useWidth(fallback = 600) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.round(entry.contentRect.width);
      if (next > 0) setWidth(next);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, width };
}

/* Small, dependency-free SVG charts. One measure per chart (no dual axes),
   a readout line instead of floating tooltips so values work on touch too,
   and every mark is focusable for keyboard users. */

export type BarDatum = { key: string; label: string; value: number; goal?: number };

export function GoalBarChart({
  data,
  color,
  unit,
  formatLabel,
  height = 160,
  ariaLabel,
}: {
  data: BarDatum[];
  color: string;
  unit: string;
  formatLabel: (datum: BarDatum) => string;
  height?: number;
  ariaLabel: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const { ref, width } = useWidth();
  const padTop = 8;
  const padBottom = 22;
  const plotHeight = height - padTop - padBottom;
  const max = Math.max(1, ...data.map((d) => Math.max(d.value, d.goal || 0))) * 1.08;
  const slot = width / Math.max(1, data.length);
  const barWidth = Math.min(28, slot * 0.6);
  const y = (value: number) => padTop + plotHeight - (value / max) * plotHeight;
  const shown = active ?? data.length - 1;
  const current = data[shown];

  return (
    <div className="chart" ref={ref}>
      <div className="chart-readout" aria-live="polite">
        {current ? (
          <>
            <span>{formatLabel(current)}</span>
            <strong className="num">
              {Math.round(current.value)}
              {current.goal ? (
                <small>
                  {" "}
                  / {Math.round(current.goal)} {unit}
                </small>
              ) : (
                <small> {unit}</small>
              )}
            </strong>
          </>
        ) : null}
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        onPointerLeave={() => setActive(null)}
      >
        {[0.5, 1].map((fraction) => (
          <line
            key={fraction}
            className="chart-grid"
            x1={0}
            x2={width}
            y1={y(max * fraction / 1.08)}
            y2={y(max * fraction / 1.08)}
          />
        ))}
        <line className="chart-axis" x1={0} x2={width} y1={y(0)} y2={y(0)} />
        {data.map((d, i) => {
          const cx = slot * i + slot / 2;
          const barTop = y(d.value);
          const h = Math.max(0, y(0) - barTop);
          const r = Math.min(4, barWidth / 2, h);
          const x0 = cx - barWidth / 2;
          const reached = d.goal ? d.value >= d.goal : false;
          return (
            <g
              key={d.key}
              tabIndex={0}
              role="button"
              aria-label={`${formatLabel(d)}: ${Math.round(d.value)}${d.goal ? ` / ${Math.round(d.goal)}` : ""} ${unit}`}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onClick={() => setActive(i)}
              className="chart-bar"
            >
              {/* Hit target wider than the bar */}
              <rect x={slot * i} y={0} width={slot} height={height} fill="transparent" />
              {h > 0 ? (
                <path
                  d={`M${x0},${y(0)} V${barTop + r} Q${x0},${barTop} ${x0 + r},${barTop} H${x0 + barWidth - r} Q${x0 + barWidth},${barTop} ${x0 + barWidth},${barTop + r} V${y(0)} Z`}
                  fill={color}
                  opacity={active === null || active === i ? (reached ? 1 : 0.55) : 0.3}
                />
              ) : null}
              {d.goal ? (
                <line
                  className="chart-goal"
                  x1={x0 - 4}
                  x2={x0 + barWidth + 4}
                  y1={y(d.goal)}
                  y2={y(d.goal)}
                />
              ) : null}
              {slot >= 22 || i % Math.ceil(22 / slot) === 0 ? (
                <text className="chart-tick" x={cx} y={height - 6} textAnchor="middle">
                  {d.label}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export type LinePoint = { key: string; x: number; value: number; label: string };

export function LineChart({
  points,
  color,
  unit,
  height = 180,
  ariaLabel,
}: {
  points: LinePoint[];
  color: string;
  unit: string;
  height?: number;
  ariaLabel: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const { ref, width } = useWidth();
  const pad = { top: 10, bottom: 22, left: 8, right: 8 };
  if (points.length === 0) return null;

  const xs = points.map((p) => p.x);
  const vs = points.map((p) => p.value);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minV = Math.min(...vs) - 0.5;
  const maxV = Math.max(...vs) + 0.5;
  const sx = (x: number) =>
    pad.left + (maxX === minX ? 0.5 : (x - minX) / (maxX - minX)) * (width - pad.left - pad.right);
  const sy = (v: number) =>
    pad.top + (1 - (v - minV) / (maxV - minV)) * (height - pad.top - pad.bottom);
  const path = points.map((p, i) => `${i ? "L" : "M"}${sx(p.x)},${sy(p.value)}`).join(" ");
  const shown = active ?? points.length - 1;
  const current = points[shown];

  return (
    <div className="chart" ref={ref}>
      <div className="chart-readout" aria-live="polite">
        <span>{current.label}</span>
        <strong className="num">
          {current.value.toFixed(1)}
          <small> {unit}</small>
        </strong>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
        onPointerMove={(event) => {
          const rect = (event.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((event.clientX - rect.left) / rect.width) * width;
          let nearest = 0;
          points.forEach((p, i) => {
            if (Math.abs(sx(p.x) - px) < Math.abs(sx(points[nearest].x) - px)) nearest = i;
          });
          setActive(nearest);
        }}
        onPointerLeave={() => setActive(null)}
      >
        <line className="chart-grid" x1={0} x2={width} y1={sy((minV + maxV) / 2)} y2={sy((minV + maxV) / 2)} />
        <text className="chart-tick" x={4} y={sy(maxV - 0.5) - 2}>
          {(maxV - 0.5).toFixed(1)}
        </text>
        <text className="chart-tick" x={4} y={sy(minV + 0.5) + 12}>
          {(minV + 0.5).toFixed(1)}
        </text>
        <path d={path} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
        <line
          className="chart-crosshair"
          x1={sx(current.x)}
          x2={sx(current.x)}
          y1={pad.top}
          y2={height - pad.bottom}
        />
        {points.map((p, i) => (
          <circle
            key={p.key}
            cx={sx(p.x)}
            cy={sy(p.value)}
            r={i === shown ? 6 : 4}
            fill={color}
            stroke="var(--surface)"
            strokeWidth={2}
            tabIndex={0}
            aria-label={`${p.label}: ${p.value.toFixed(1)} ${unit}`}
            onFocus={() => setActive(i)}
          />
        ))}
        <text className="chart-tick" x={sx(points[0].x)} y={height - 6} textAnchor="start">
          {points[0].label}
        </text>
        {points.length > 1 ? (
          <text
            className="chart-tick"
            x={sx(points[points.length - 1].x)}
            y={height - 6}
            textAnchor="end"
          >
            {points[points.length - 1].label}
          </text>
        ) : null}
      </svg>
    </div>
  );
}
