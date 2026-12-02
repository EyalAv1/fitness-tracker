import { ReactNode, useEffect, useState } from "react";
import { IconAlert, IconCheck, IconClose } from "./Icons";

/* ------------------------------------------------------------------ */
/* Progress rings — calories (outer) and protein (inner)              */
/* ------------------------------------------------------------------ */

type Ring = { value: number; goal: number; color: string };

export function ProgressRings({
  rings,
  size = 240,
  children,
  className = "rings",
}: {
  rings: Ring[];
  size?: number;
  children?: ReactNode;
  className?: string;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const stroke = 16;
  const gap = 6;
  const center = size / 2;

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-hidden>
        {rings.map((ring, index) => {
          const radius = center - stroke / 2 - index * (stroke + gap);
          const circumference = 2 * Math.PI * radius;
          const ratio =
            ring.goal > 0 ? Math.min(1, Math.max(0, ring.value / ring.goal)) : 0;
          const offset = circumference * (1 - (mounted ? ratio : 0));
          return (
            <g key={index}>
              <circle
                className="ring-track"
                cx={center}
                cy={center}
                r={radius}
                stroke={ring.color}
                strokeOpacity={0.14}
              />
              <circle
                className="ring-value"
                cx={center}
                cy={center}
                r={radius}
                stroke={ring.color}
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                style={{
                  filter: `drop-shadow(0 0 6px ${ring.color}55)`,
                }}
              />
            </g>
          );
        })}
      </svg>
      {children ? <div className="rings-center">{children}</div> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sheet — bottom sheet on mobile, dialog on desktop                  */
/* ------------------------------------------------------------------ */

export function Sheet({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  return (
    <div
      className="sheet-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="sheet" role="dialog" aria-modal="true">
        <div className="sheet-handle" />
        <div className="sheet-header">
          <div>
            <h3>{title}</h3>
            {subtitle ? (
              <div className="text-muted" style={{ marginTop: 4 }}>
                {subtitle}
              </div>
            ) : null}
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close"
          >
            <IconClose />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toast — transient status message                                   */
/* ------------------------------------------------------------------ */

export function Toast({
  message,
  onDone,
}: {
  message: string;
  onDone: () => void;
}) {
  useEffect(() => {
    if (!message) return;
    const id = window.setTimeout(onDone, 3200);
    return () => window.clearTimeout(id);
  }, [message, onDone]);

  if (!message) return null;

  const isSuccess = message.startsWith("✓");
  const text = isSuccess ? message.replace(/^✓\s*/, "") : message;

  return (
    <div
      className={`toast ${isSuccess ? "success" : "error"}`}
      role="status"
      aria-live="polite"
    >
      {isSuccess ? <IconCheck /> : <IconAlert />}
      <span>{text}</span>
    </div>
  );
}

export function PageLoading({ label }: { label: string }) {
  return (
    <div className="page-loading" role="status">
      <div className="spinner" />
      <span className="visually-hidden">{label}</span>
    </div>
  );
}
