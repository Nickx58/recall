"use client";

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icons";
import { formatDate, getToday } from "@/lib/schedule";
import type { Flashcard, ReviewRating, Topic } from "@/lib/types";

type Props = {
  topics: Topic[];
  cards: Flashcard[];
  onGenerate: (topicId: string) => Promise<boolean>;
  onReview: (card: Flashcard, rating: ReviewRating) => Promise<boolean>;
  onDelete: (card: Flashcard) => void;
};

export function FlashcardStudio({ topics, cards, onGenerate, onReview, onDelete }: Props) {
  const [topicId, setTopicId] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (topics.length && !topics.some((topic) => topic.id === topicId)) setTopicId(topics[0].id);
    if (!topics.length) setTopicId("");
  }, [topics, topicId]);

  const selectedTopicCards = useMemo(() => cards.filter((card) => card.topic_id === topicId), [cards, topicId]);
  const dueCards = useMemo(() => selectedTopicCards.filter((card) => card.due_date <= getToday()).sort((a, b) => a.due_date.localeCompare(b.due_date)), [selectedTopicCards]);
  const currentCard = dueCards[0];

  const generate = async () => {
    if (!topicId || generating) return;
    setGenerating(true);
    await onGenerate(topicId);
    setGenerating(false);
  };

  const rate = async (rating: ReviewRating) => {
    if (!currentCard || saving) return;
    setSaving(true);
    const saved = await onReview(currentCard, rating);
    setSaving(false);
    if (saved) setRevealed(false);
  };

  return <section className="surface flashcard-panel" aria-labelledby="flashcard-title">
    <div className="section-title-row"><div><h2 id="flashcard-title">Flashcard studio</h2><p className="section-hint">Topic notes are sent to OpenRouter to make cards. Check AI answers before memorizing.</p></div><span className="count-badge flashcard-count">{cards.length} cards</span></div>
    <div className="flashcard-tools"><label className="flashcard-select-label">Topic<select className="text-input select-input" value={topicId} onChange={(event) => { setTopicId(event.target.value); setRevealed(false); }} disabled={!topics.length}>{topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name}</option>)}</select></label><button className="primary-dark generate-button" onClick={() => void generate()} disabled={!topicId || generating}>{generating ? <><span className="loading-dots" /> Making cards…</> : <><Icon name="spark" size={17} /> Generate with AI</>}</button></div>
    {currentCard ? <div className="study-card" aria-live="polite"><div className="study-card-top"><span>QUESTION</span><span>{dueCards.length} due</span></div><p className="study-front">{currentCard.front}</p>{revealed ? <><div className="study-answer"><span>ANSWER</span><p>{currentCard.back}</p></div><p className="rating-prompt">How well did you remember?</p><div className="rating-grid">{(["again", "hard", "good", "easy"] as ReviewRating[]).map((rating) => <button key={rating} className={`rating-button rating-${rating}`} onClick={() => void rate(rating)} disabled={saving}><strong>{saving ? "Saving…" : rating[0].toUpperCase() + rating.slice(1)}</strong></button>)}</div></> : <button className="reveal-button" onClick={() => setRevealed(true)}>Show answer <Icon name="arrow" size={16} /></button>}</div>
      : <div className="flashcard-empty"><span className="empty-spark"><Icon name="book" size={21} /></span><strong>{topics.length ? selectedTopicCards.length ? "No cards due right now" : "No flashcards for this topic yet" : "Add a topic to get started"}</strong><p>{topics.length ? selectedTopicCards.length ? `Next card ${formatDate(selectedTopicCards[0].due_date)}. You can create more cards anytime.` : "Generate three recall cards from your topic and its notes." : "Create a learning topic first, then turn it into flashcards."}</p></div>}
    {selectedTopicCards.length > 0 && <details className="saved-cards-details"><summary>Saved cards for this topic <span>{selectedTopicCards.length}</span></summary><ul>{selectedTopicCards.map((card) => <li key={card.id}><span>{card.front}</span><small>Due {formatDate(card.due_date)}</small><button className="delete-topic-button" onClick={() => onDelete(card)} aria-label="Delete flashcard"><Icon name="trash" size={15} /></button></li>)}</ul></details>}
  </section>;
}
