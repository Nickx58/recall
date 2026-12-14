import type { ReviewRating } from "@/lib/types";

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30] as const;

export function getToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T12:00:00`);
  result.setDate(result.getDate() + days);
  return `${result.getFullYear()}-${String(result.getMonth() + 1).padStart(2, "0")}-${String(result.getDate()).padStart(2, "0")}`;
}

export function nextInterval(reviewCount: number, rating: ReviewRating): number {
  if (rating === "again") return 1;
  const base = REVIEW_INTERVALS[Math.min(reviewCount, REVIEW_INTERVALS.length - 1)];
  if (rating === "hard") return Math.max(1, Math.round(base * 0.7));
  if (rating === "easy") return Math.min(60, Math.ceil(base * 1.3));
  return base;
}

export function formatDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

