"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { formatDate, getToday } from "@/lib/schedule";
import type { ReviewEvent, Topic } from "@/lib/types";

type Props = {
  topics: Topic[];
  events: ReviewEvent[];
  onComplete: (topic: Topic) => Promise<boolean>;
  onStartReview: () => void;
};

export function DueToday({ topics, events, onComplete, onStartReview }: Props) {
  const [savingIds, setSavingIds] = useState<string[]>([]);
  const today = getToday();
  const completedIds = useMemo(() => new Set(events.filter((event) => {
    const reviewed = new Date(event.reviewed_at);
    const reviewedDate = `${reviewed.getFullYear()}-${String(reviewed.getMonth() + 1).padStart(2, "0")}-${String(reviewed.getDate()).padStart(2, "0")}`;
    return reviewedDate === today;
  }).map((event) => event.topic_id)), [events, today]);
  const visibleTopics = useMemo(() => topics.filter((topic) => topic.next_review <= today || completedIds.has(topic.id))
    .sort((a, b) => Number(completedIds.has(a.id)) - Number(completedIds.has(b.id)) || a.next_review.localeCompare(b.next_review)), [topics, today, completedIds]);

  const completeRevision = async (topic: Topic) => {
    if (savingIds.includes(topic.id) || completedIds.has(topic.id)) return;
    setSavingIds((current) => [...current, topic.id]);
    await onComplete(topic);
    setSavingIds((current) => current.filter((id) => id !== topic.id));
  };

  return <section className="surface due-page" aria-labelledby="due-page-title">
    <div className="due-page-heading">
      <div><p className="eyebrow">YOUR REVIEW QUEUE</p><h1 id="due-page-title">Due today</h1><p>Check a problem after reviewing it. This records a Good rating and schedules its next review.</p></div>
      <span className="count-badge">{visibleTopics.length} {visibleTopics.length === 1 ? "problem" : "problems"}</span>
    </div>

    {visibleTopics.length ? <>
      <div className="due-topic-list">
        {visibleTopics.map((topic) => {
          const overdue = topic.next_review < getToday();
          const completed = completedIds.has(topic.id);
          return <div className={`due-topic-row ${completed ? "completed" : ""}`} key={topic.id}>
            <label className="revision-checkbox-label" aria-label={`${completed ? "Completed" : "Mark complete"}: ${topic.name}`}>
              <input type="checkbox" checked={completed} disabled={completed || savingIds.includes(topic.id)} onChange={() => void completeRevision(topic)} />
              <span className="revision-checkbox-mark" />
            </label>
            <Link className="due-topic-link" href={`/topic/${topic.id}`}>
              <span className="due-topic-copy"><strong>{topic.name}</strong><span>{topic.category} · {topic.review_count} {topic.review_count === 1 ? "review" : "reviews"} completed</span></span>
              <span className={`status-pill ${completed ? "status-upcoming" : overdue ? "status-overdue" : "status-due"}`}>{completed ? "Completed today" : overdue ? `Overdue · ${formatDate(topic.next_review)}` : "Due today"}</span>
              <Icon name="arrow" size={17} />
            </Link>
          </div>;
        })}
      </div>
      <button className="primary-dark full-button due-start-button" onClick={onStartReview}>Start revision session <Icon name="arrow" size={18} /></button>
    </> : <div className="due-empty"><span className="empty-spark"><Icon name="check" size={22} /></span><div><strong>You&apos;re all caught up</strong><p>Your next reviews will appear here when they are due.</p></div></div>}

  </section>;
}
