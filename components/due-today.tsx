"use client";

import { useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { formatDate, getToday } from "@/lib/schedule";
import type { ReviewEvent, Topic } from "@/lib/types";

type Props = {
  topics: Topic[];
  events: ReviewEvent[];
  onStartReview: (topic?: Topic) => void;
};

export function DueToday({ topics, events, onStartReview }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedTopic = useMemo(() => topics.find((topic) => topic.id === selectedId) ?? null, [topics, selectedId]);
  const selectedEvents = useMemo(() => events
    .filter((event) => event.topic_id === selectedId)
    .sort((a, b) => b.reviewed_at.localeCompare(a.reviewed_at)), [events, selectedId]);

  return <section className="surface due-page" aria-labelledby="due-page-title">
    <div className="due-page-heading">
      <div><p className="eyebrow">YOUR REVIEW QUEUE</p><h1 id="due-page-title">Due today</h1><p>Topics ready to review, including anything overdue.</p></div>
      <span className="count-badge">{topics.length} {topics.length === 1 ? "problem" : "problems"}</span>
    </div>

    {topics.length ? <>
      <div className="due-topic-list">
        {topics.map((topic) => {
          const overdue = topic.next_review < getToday();
          return <button className="due-topic-row" type="button" key={topic.id} onClick={() => setSelectedId(topic.id)}>
            <span className="due-topic-copy"><strong>{topic.name}</strong><span>{topic.category} · {topic.review_count} {topic.review_count === 1 ? "review" : "reviews"} completed</span></span>
            <span className={`status-pill ${overdue ? "status-overdue" : "status-due"}`}>{overdue ? `Overdue · ${formatDate(topic.next_review)}` : "Due today"}</span>
            <Icon name="arrow" size={17} />
          </button>;
        })}
      </div>
      <button className="primary-dark full-button due-start-button" onClick={() => onStartReview()}>Start revision session <Icon name="arrow" size={18} /></button>
    </> : <div className="due-empty"><span className="empty-spark"><Icon name="check" size={22} /></span><div><strong>You&apos;re all caught up</strong><p>Your next reviews will appear here when they are due.</p></div></div>}

    {selectedTopic && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedId(null); }}>
      <section className="modal topic-detail-modal" role="dialog" aria-modal="true" aria-labelledby="topic-detail-title">
        <button className="modal-close" onClick={() => setSelectedId(null)} aria-label="Close topic details"><Icon name="close" size={20} /></button>
        <p className="eyebrow">TOPIC DETAILS</p>
        <h2 id="topic-detail-title">{selectedTopic.name}</h2>
        <div className="topic-detail-meta"><span>{selectedTopic.category}</span><span>{selectedTopic.difficulty} difficulty</span><span>{selectedTopic.review_count} {selectedTopic.review_count === 1 ? "review" : "reviews"} completed</span></div>
        <section className="detail-section"><h3>Your notes</h3><p className={selectedTopic.notes ? "" : "detail-muted"}>{selectedTopic.notes || "No notes have been added for this topic yet."}</p></section>
        {selectedTopic.resource_url && <a className="detail-resource" href={selectedTopic.resource_url} target="_blank" rel="noreferrer">Open problem link in a new tab <Icon name="arrow" size={15} /></a>}
        <section className="detail-section review-history"><h3>Review history <span>{selectedEvents.length}</span></h3>
          {selectedEvents.length ? <ul>{selectedEvents.map((event) => <li key={event.id}><span className="history-rating">{event.rating[0].toUpperCase() + event.rating.slice(1)}</span><time dateTime={event.reviewed_at}>{new Date(event.reviewed_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time></li>)}</ul> : <p className="detail-muted">This topic hasn&apos;t been reviewed yet.</p>}
        </section>
        <button className="primary-dark full-button" onClick={() => onStartReview(selectedTopic)}>Review this topic <Icon name="arrow" size={18} /></button>
      </section>
    </div>}
  </section>;
}
