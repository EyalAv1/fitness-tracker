import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Deletes after a grace period so the user can undo. Items are hidden
 * immediately; the real delete runs when the timer fires or the component
 * unmounts. A failed delete un-hides the item and reports the error.
 */
export function useUndoableDelete(
  performDelete: (id: string) => Promise<unknown>,
  onDeleted: () => void,
  onError: (error: unknown) => void,
  delayMs = 5000,
) {
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const timers = useRef(new Map<string, number>());
  const callbacks = useRef({ performDelete, onDeleted, onError });
  callbacks.current = { performDelete, onDeleted, onError };

  const commit = useCallback(async (id: string) => {
    timers.current.delete(id);
    try {
      await callbacks.current.performDelete(id);
      callbacks.current.onDeleted();
    } catch (error) {
      setHidden((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      callbacks.current.onError(error);
    }
  }, []);

  const remove = useCallback(
    (id: string) => {
      setHidden((prev) => new Set(prev).add(id));
      const timer = window.setTimeout(() => commit(id), delayMs);
      timers.current.set(id, timer);
    },
    [commit, delayMs],
  );

  const undo = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) window.clearTimeout(timer);
    timers.current.delete(id);
    setHidden((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }, []);

  // Leaving the page commits pending deletes instead of dropping them.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((timer, id) => {
        window.clearTimeout(timer);
        callbacks.current.performDelete(id).catch(() => undefined);
      });
      pending.clear();
    };
  }, []);

  return { hidden, remove, undo };
}
