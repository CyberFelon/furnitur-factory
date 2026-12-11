import { useCallback, useState } from 'react';

const LIMIT = 200;

// Undo/redo for the plan document.
// - commit(next | fn):   a finished change (adds an undo step)
// - preview(next | fn):  live change while dragging (no undo step yet)
// - commitFrom(base):    ends a drag that started from `base` (one undo step for the whole drag)
export default function useHistory(initial) {
  const [state, setState] = useState({ past: [], present: initial, future: [] });

  const commit = useCallback((next) => setState((s) => {
    const value = typeof next === 'function' ? next(s.present) : next;
    if (value === s.present) return s;
    return { past: [...s.past, s.present].slice(-LIMIT), present: value, future: [] };
  }), []);

  const preview = useCallback((next) => setState((s) => ({
    ...s,
    present: typeof next === 'function' ? next(s.present) : next,
  })), []);

  const commitFrom = useCallback((base) => setState((s) => (s.present === base
    ? s
    : { past: [...s.past, base].slice(-LIMIT), present: s.present, future: [] })), []);

  const undo = useCallback(() => setState((s) => (s.past.length
    ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] }
    : s)), []);

  const redo = useCallback(() => setState((s) => (s.future.length
    ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) }
    : s)), []);

  const reset = useCallback((value) => setState({ past: [], present: value, future: [] }), []);

  return {
    doc: state.present,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    commit, preview, commitFrom, undo, redo, reset,
  };
}
