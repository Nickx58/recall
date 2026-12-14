import type { Flashcard, KarmaEvent, ReviewEvent, StudyTask, Topic } from "@/lib/types";

const STORAGE_KEY = "reprise.topics.v1";
const REVIEW_STORAGE_KEY = "reprise.reviews.v1";
const FLASHCARD_STORAGE_KEY = "reprise.flashcards.v1";
const TASK_STORAGE_KEY = "reprise.tasks.v1";
const KARMA_STORAGE_KEY = "reprise.karma.v1";

function readArray<T>(key: string, validate: (item: unknown) => item is T): T[] {
  if (typeof window === "undefined") return [];
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(saved) ? saved.filter(validate) : [];
  } catch { return []; }
}

function saveArray<T>(key: string, values: T[]): void {
  if (typeof window === "undefined") return;
  try { window.localStorage.setItem(key, JSON.stringify(values)); } catch { /* Browser storage is optional. */ }
}

export const localFlashcards = () => readArray<Flashcard>(FLASHCARD_STORAGE_KEY, (item): item is Flashcard => isRecord(item) && typeof item.id === "string" && typeof item.topic_id === "string" && typeof item.front === "string" && typeof item.back === "string" && typeof item.due_date === "string");
export const localTasks = () => readArray<StudyTask>(TASK_STORAGE_KEY, (item): item is StudyTask => isRecord(item) && typeof item.id === "string" && typeof item.title === "string" && typeof item.due_date === "string");
export const localKarma = () => readArray<KarmaEvent>(KARMA_STORAGE_KEY, (item): item is KarmaEvent => isRecord(item) && typeof item.id === "string" && typeof item.points === "number");
export const saveLocalFlashcards = (items: Flashcard[]) => saveArray(FLASHCARD_STORAGE_KEY, items);
export const saveLocalTasks = (items: StudyTask[]) => saveArray(TASK_STORAGE_KEY, items);
export const saveLocalKarma = (items: KarmaEvent[]) => saveArray(KARMA_STORAGE_KEY, items);

export function localReviewEvents(): ReviewEvent[] {
  return readArray<ReviewEvent>(REVIEW_STORAGE_KEY, (event): event is ReviewEvent => isRecord(event) && typeof event.id === "string" && typeof event.reviewed_at === "string");
}

export function saveLocalReviewEvents(events: ReviewEvent[]): void {
  saveArray(REVIEW_STORAGE_KEY, events);
}

export function localTopics(): Topic[] {
  if (typeof window === "undefined") return [];
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(isTopic).map((topic) => ({
      ...topic,
      category: topic.category || "Other",
      difficulty: topic.difficulty || "medium",
      resource_url: topic.resource_url || "",
    }));
  } catch {
    return [];
  }
}

export function saveLocalTopics(topics: Topic[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(topics));
  } catch {
    // The app remains usable if browser storage is disabled or full.
  }
}

function isTopic(value: unknown): value is Topic {
  if (!value || typeof value !== "object") return false;
  const topic = value as Partial<Topic>;
  return typeof topic.id === "string" && typeof topic.name === "string"
    && typeof topic.next_review === "string" && Number.isInteger(topic.review_count);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
