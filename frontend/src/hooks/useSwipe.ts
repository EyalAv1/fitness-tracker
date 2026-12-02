import { useRef } from "react";

/**
 * Horizontal swipe detection for touch screens. Returns handlers to spread on
 * an element. In RTL the directions are mirrored so "next" always follows the
 * reading direction.
 */
export function useSwipe(
  onPrev: () => void,
  onNext: () => void,
  rtl = false,
  threshold = 70,
) {
  const start = useRef<{ x: number; y: number } | null>(null);

  return {
    onTouchStart: (event: React.TouchEvent) => {
      const touch = event.touches[0];
      start.current = { x: touch.clientX, y: touch.clientY };
    },
    onTouchEnd: (event: React.TouchEvent) => {
      if (!start.current) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.current.x;
      const dy = touch.clientY - start.current.y;
      start.current = null;
      // Ignore mostly-vertical gestures (scrolling) and swipes that start on
      // inputs or horizontally scrollable areas.
      if (Math.abs(dx) < threshold || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, select, textarea, .segmented, .no-swipe")) return;
      const swipedLeft = dx < 0;
      if (swipedLeft !== rtl) onNext();
      else onPrev();
    },
  };
}
