import { tracks, goals, type Track, type TopicRef } from "../data/curriculum";

/** A topic's id is "<track>/<slug>", the same as its MDX file path under src/content/topics. */
export const topicId = (trackId: string, slug: string) => `${trackId}/${slug}`;
export const topicHref = (id: string) => `/topics/${id}/`;

export interface FlatTopic extends TopicRef {
  id: string;
  track: Track;
  /** 1-based position inside its track. */
  index: number;
}

/** Every topic in road order: main tracks first, then branches. */
export function allTopics(): FlatTopic[] {
  const ordered = [...tracks.filter((t) => t.main), ...tracks.filter((t) => !t.main)];
  return ordered.flatMap((track) =>
    track.topics.map((tp, i) => ({ ...tp, id: topicId(track.id, tp.slug), track, index: i + 1 })),
  );
}

export function findTopic(id: string): FlatTopic | undefined {
  return allTopics().find((t) => t.id === id);
}

export function findTrack(id: string): Track | undefined {
  return tracks.find((t) => t.id === id);
}

/** Previous and next topic inside the same track (whether written yet or not). */
export function neighbours(id: string): { prev?: FlatTopic; next?: FlatTopic } {
  const tp = findTopic(id);
  if (!tp) return {};
  const same = allTopics().filter((t) => t.track.id === tp.track.id);
  const i = same.findIndex((t) => t.id === id);
  return { prev: same[i - 1], next: same[i + 1] };
}

/** First ready topic (in road order) that is not completed yet. */
export function nextTopic(ready: Set<string>, completed: Set<string>, goalTracks: string[] | null = null): FlatTopic | undefined {
  return allTopics().find(
    (t) => ready.has(t.id) && !completed.has(t.id) && (!goalTracks || goalTracks.includes(t.track.id)),
  );
}

export const counts = () => ({ tracks: tracks.length, topics: allTopics().length, goals: goals.length - 1 });

export { tracks, goals };
