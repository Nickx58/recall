export const CATEGORIES = ["DSA", "JavaScript", "React", "System Design", "Languages", "Science", "Other"] as const;

export type Difficulty = "easy" | "medium" | "hard";
export type ReviewRating = "again" | "hard" | "good" | "easy";

export type Topic = {
  id: string;
  name: string;
  category: string;
  notes: string;
  resource_url: string;
  difficulty: Difficulty;
  review_count: number;
  next_review: string;
  created_at: string;
};

export type Flashcard = {
  id: string;
  topic_id: string;
  front: string;
  back: string;
  due_date: string;
  review_count: number;
  created_at: string;
};

export type StudyTask = {
  id: string;
  title: string;
  due_date: string;
  completed_at: string | null;
  created_at: string;
};

export type KarmaEvent = {
  id: string;
  source_type: "topic" | "flashcard" | "task";
  source_id: string;
  due_date: string;
  points: number;
  awarded_at: string;
};

export type ReviewEvent = {
  id: string;
  topic_id: string;
  rating: ReviewRating;
  reviewed_at: string;
};
