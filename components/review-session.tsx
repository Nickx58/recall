"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";
import { REVIEW_INTERVALS } from "@/lib/schedule";
import type { ReviewRating, Topic } from "@/lib/types";

type Props = { topics: Topic[]; onClose: () => void; onReview: (topic: Topic, rating: ReviewRating) => Promise<boolean> };
const ratings: { value: ReviewRating; label: string; detail: string }[] = [
  { value: "again", label: "Again", detail: "1 day" },
  { value: "hard", label: "Hard", detail: "Shorter" },
  { value: "good", label: "Good", detail: "On schedule" },
  { value: "easy", label: "Easy", detail: "Longer" },
];

export function ReviewSession({ topics, onClose, onReview }: Props) {
  const [showNotes, setShowNotes] = useState(false);
  const [saving, setSaving] = useState(false);
  const [sessionTotal] = useState(topics.length);
  const topic = topics[0];

  const rateTopic = async (rating: ReviewRating) => {
    if (!topic || saving) return;
    setSaving(true);
    const success = await onReview(topic, rating);
    setSaving(false);
    if (success) setShowNotes(false);
  };

  const completedCount = sessionTotal - topics.length;
  const interval = topic ? REVIEW_INTERVALS[Math.min(topic.review_count + 1, REVIEW_INTERVALS.length - 1)] : 0;

  return (
    <div className="modal-backdrop review-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal review-modal" role="dialog" aria-modal="true" aria-labelledby="review-modal-title">
        <button className="modal-close" onClick={onClose} aria-label="Close review"><Icon name="close" size={20} /></button>
        {!topic ? <div className="session-complete"><span className="complete-icon"><Icon name="check" size={28} /></span><p className="eyebrow">SESSION COMPLETE</p><h2 id="review-modal-title">That&apos;s today&apos;s reviews done.</h2><p>You&apos;ve completed your due topics. Come back tomorrow to keep the momentum going.</p><button className="primary-dark full-button" onClick={onClose}>Back to dashboard</button></div> : <>
          <div className="session-meta"><span className="eyebrow">TODAY&apos;S REVISION</span><span className="session-count">{completedCount + 1} of {sessionTotal}</span></div>
          <div className="session-progress"><span style={{ width: `${Math.max(4, (completedCount / sessionTotal) * 100)}%` }} /></div>
          <div className="session-category">{topic.category} <span>·</span> {topic.difficulty} difficulty</div>
          <h2 className="session-title" id="review-modal-title">{topic.name}</h2>
          {topic.notes && <div className={`session-notes ${showNotes ? "revealed" : ""}`}>
            {showNotes ? <p>{topic.notes}</p> : <button className="reveal-button" onClick={() => setShowNotes(true)}>Show notes / answer <Icon name="arrow" size={16} /></button>}
          </div>}
          <div className="rating-prompt">How well did you remember it?</div>
          <div className="rating-grid">{ratings.map((rating) => <button className={`rating-button rating-${rating.value}`} key={rating.value} onClick={() => void rateTopic(rating.value)} disabled={saving}>
            <strong>{saving ? "Saving…" : rating.label}</strong><span>{rating.value === "good" ? `${interval} days` : rating.detail}</span>
          </button>)}</div>
          <p className="session-footnote">Your answer sets the next review date and helps estimate retention.</p>
        </>}
      </section>
    </div>
  );
}
