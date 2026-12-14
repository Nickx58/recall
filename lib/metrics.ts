import type { ReviewEvent } from "@/lib/types";
import { getToday } from "@/lib/schedule";

function localDateKey(value: string): string {
  const date = new Date(value);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function calculateStreak(events: ReviewEvent[]): number {
  const reviewedDays = new Set(events.map((event) => localDateKey(event.reviewed_at)));
  let date = getToday();
  if (!reviewedDays.has(date)) {
    const yesterday = new Date(`${date}T12:00:00`);
    yesterday.setDate(yesterday.getDate() - 1);
    date = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;
  }
  let streak = 0;
  while (reviewedDays.has(date)) {
    streak += 1;
    const previous = new Date(`${date}T12:00:00`);
    previous.setDate(previous.getDate() - 1);
    date = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}-${String(previous.getDate()).padStart(2, "0")}`;
  }
  return streak;
}

export function calculateRetention(events: ReviewEvent[]): number | null {
  if (!events.length) return null;
  const remembered = events.filter((event) => event.rating === "good" || event.rating === "easy").length;
  return Math.round((remembered / events.length) * 100);
}

export function lastSevenDays(events: ReviewEvent[]): { label: string; count: number }[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return { label: date.toLocaleDateString(undefined, { weekday: "short" }), count: events.filter((event) => localDateKey(event.reviewed_at) === key).length };
  });
}
