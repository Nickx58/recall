"use client";

import { useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { CATEGORIES, type Difficulty } from "@/lib/types";

type TopicInput = { name: string; category: string; notes: string; resource_url: string; difficulty: Difficulty };
type Props = {
  onClose: () => void;
  onCreate: (topic: TopicInput) => Promise<boolean>;
};

export function TopicForm({ onClose, onCreate }: Props) {
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [isSaving, setIsSaving] = useState(false);
  const [linkError, setLinkError] = useState("");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;
    const values = new FormData(event.currentTarget);
    const resourceUrl = String(values.get("resource_url") ?? "").trim();
    if (resourceUrl) {
      try {
        const parsed = new URL(resourceUrl);
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") throw new Error("Use an HTTP or HTTPS link.");
      } catch {
        setLinkError("Enter a valid HTTP or HTTPS link.");
        return;
      }
    }
    setLinkError("");
    setIsSaving(true);
    const saved = await onCreate({
      name: String(values.get("name") ?? "").trim(),
      category: String(values.get("category") ?? "Other"),
      notes: String(values.get("notes") ?? "").trim(),
      resource_url: resourceUrl,
      difficulty,
    });
    setIsSaving(false);
    if (saved) onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal topic-modal" role="dialog" aria-modal="true" aria-labelledby="topic-modal-title">
        <button className="modal-close" onClick={onClose} aria-label="Close dialog"><Icon name="close" size={20} /></button>
        <div className="modal-header"><span className="modal-mark"><Icon name="plus" size={21} /></span><p className="eyebrow">BUILD YOUR LEARNING LIBRARY</p><h2 id="topic-modal-title">Add a new topic</h2><p className="modal-description">Capture a question, concept, or problem you want to remember.</p></div>
        <form onSubmit={submit}>
          <label className="field-label" htmlFor="topic-name">Topic name</label>
          <input className="text-input" id="topic-name" name="name" placeholder="e.g. Implement Promise.all()" maxLength={100} required autoFocus />
          <label className="field-label" htmlFor="topic-category">Category</label>
          <select className="text-input select-input" id="topic-category" name="category" defaultValue="JavaScript">{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select>
          <label className="field-label" htmlFor="topic-resource">Problem link <span className="optional-label">Optional</span></label>
          <input className="text-input" id="topic-resource" name="resource_url" type="url" placeholder="https://leetcode.com/problems/…" maxLength={500} aria-invalid={Boolean(linkError)} aria-describedby={linkError ? "resource-error" : undefined} />
          {linkError && <p className="form-error" id="resource-error">{linkError}</p>}
          <label className="field-label" htmlFor="topic-notes">Notes / question <span className="optional-label">Optional</span></label>
          <textarea className="text-input notes-input" id="topic-notes" name="notes" placeholder="Add notes, solution, or a reference link…" maxLength={1200} rows={4} />
          <fieldset className="difficulty-field"><legend className="field-label">Difficulty</legend><div className="difficulty-options">{(["easy", "medium", "hard"] as Difficulty[]).map((option) => <button key={option} type="button" className={`difficulty-chip difficulty-${option} ${difficulty === option ? "selected" : ""}`} onClick={() => setDifficulty(option)} aria-pressed={difficulty === option}>{option[0].toUpperCase() + option.slice(1)}</button>)}</div></fieldset>
          <div className="schedule-preview"><div className="schedule-heading"><Icon name="calendar" size={20} /><strong>Suggested revision schedule</strong></div><ol>{[1, 3, 7, 14, 30].map((day, index) => <li key={day}><span>{["First", "Second", "Third", "Fourth", "Fifth"][index]} revision</span><strong>Day {day}</strong></li>)}</ol></div>
          <button className="primary-dark full-button save-topic-button" type="submit" disabled={isSaving}>{isSaving ? "Saving topic…" : "Save topic"}</button>
        </form>
      </section>
    </div>
  );
}
