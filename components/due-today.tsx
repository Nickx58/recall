"use client";

import Link from "next/link";
import { Icon } from "@/components/icons";
import { formatDate, getToday } from "@/lib/schedule";
import type { Topic } from "@/lib/types";

type Props = {
  topics: Topic[];
  onStartReview: (topic?: Topic) => void;
};

export function DueToday({ topics, onStartReview }: Props) {
  return <section className="surface due-page" aria-labelledby="due-page-title">
    <div className="due-page-heading">
      <div><p className="eyebrow">YOUR REVIEW QUEUE</p><h1 id="due-page-title">Due today</h1><p>Topics ready to review, including anything overdue.</p></div>
      <span className="count-badge">{topics.length} {topics.length === 1 ? "problem" : "problems"}</span>
    </div>

    {topics.length ? <>
      <div className="due-topic-list">
        {topics.map((topic) => {
          const overdue = topic.next_review < getToday();
          return <Link className="due-topic-row" key={topic.id} href={`/topic/${topic.id}`}>
            <span className="due-topic-copy"><strong>{topic.name}</strong><span>{topic.category} · {topic.review_count} {topic.review_count === 1 ? "review" : "reviews"} completed</span></span>
            <span className={`status-pill ${overdue ? "status-overdue" : "status-due"}`}>{overdue ? `Overdue · ${formatDate(topic.next_review)}` : "Due today"}</span>
            <Icon name="arrow" size={17} />
          </Link>;
        })}
      </div>
      <button className="primary-dark full-button due-start-button" onClick={() => onStartReview()}>Start revision session <Icon name="arrow" size={18} /></button>
    </> : <div className="due-empty"><span className="empty-spark"><Icon name="check" size={22} /></span><div><strong>You&apos;re all caught up</strong><p>Your next reviews will appear here when they are due.</p></div></div>}

  </section>;
}
