/** Learner progress, saved only in this browser. Every access is guarded: storage can be blocked. */
const KEY = "course-progress-v1";

export interface Progress {
  completed: string[];
  goal?: string;
}

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    const p = raw ? (JSON.parse(raw) as Progress) : null;
    if (p && Array.isArray(p.completed)) return p;
  } catch {
    /* storage unavailable */
  }
  return { completed: [] };
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* storage unavailable: progress lasts for this visit only */
  }
}

export function setCompleted(id: string, done: boolean): Progress {
  const p = loadProgress();
  const set = new Set(p.completed);
  if (done) set.add(id);
  else set.delete(id);
  const next = { ...p, completed: [...set] };
  saveProgress(next);
  return next;
}
