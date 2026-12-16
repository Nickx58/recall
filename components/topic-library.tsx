"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { formatDate, getToday } from "@/lib/schedule";
import type { Topic } from "@/lib/types";

type Props = { topics: Topic[]; onAddTopic: () => void; onDeleteTopic: (topic: Topic) => void };

export function TopicLibrary({ topics, onAddTopic, onDeleteTopic }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const categories = useMemo(() => ["All", ...new Set(topics.map((topic) => topic.category || "Other"))], [topics]);
  const filteredTopics = useMemo(() => topics.filter((topic) =>
    (category === "All" || topic.category === category)
    && `${topic.name} ${topic.notes} ${topic.category}`.toLowerCase().includes(query.toLowerCase()),
  ), [topics, category, query]);

  return (
    <section className="surface library-card" id="learning-library" aria-labelledby="library-title">
      <div className="library-heading"><div><h2 id="library-title">My Learning</h2><span className="topic-count">{topics.length} {topics.length === 1 ? "topic" : "topics"}</span></div></div>
      <div className="library-controls"><label className="search-box"><Icon name="search" size={20} /><input type="search" placeholder="Search topics…" aria-label="Search topics" value={query} onChange={(event) => setQuery(event.target.value)} /></label><button className="primary-dark add-topic-button" onClick={onAddTopic}><Icon name="plus" size={18} /> Add topic</button></div>
      {categories.length > 1 && <div className="category-filters" role="group" aria-label="Filter by category">{categories.map((item) => <button key={item} className={`category-chip ${category === item ? "active" : ""}`} onClick={() => setCategory(item)} aria-pressed={category === item}>{item}</button>)}</div>}
      <div className="topic-list">
        {filteredTopics.map((topic) => {
          const due = topic.next_review <= getToday();
          const overdue = topic.next_review < getToday();
          return <article className="library-topic" key={topic.id}>
            <div className="topic-primary"><div className="topic-title-row"><h3><Link className="topic-detail-link" href={`/topic/${topic.id}`}>{topic.name}</Link></h3><span className={`status-pill ${overdue ? "status-overdue" : due ? "status-due" : "status-upcoming"}`}>{overdue ? "Overdue" : due ? "Due today" : "Upcoming"}</span></div><p>{topic.category} <span>·</span> {topic.review_count} {topic.review_count === 1 ? "revision" : "revisions"} completed{topic.resource_url && <> <span>·</span> <a className="resource-link" href={topic.resource_url} target="_blank" rel="noreferrer">Open problem <Icon name="arrow" size={12} /></a></>}</p></div>
            <div className="topic-next-review"><span>Next review</span><strong className={due ? "review-date-due" : ""}>{due ? "Today" : formatDate(topic.next_review)}</strong></div>
            <button className="delete-topic-button" onClick={() => onDeleteTopic(topic)} aria-label={`Delete ${topic.name}`} title="Delete topic"><Icon name="trash" size={17} /></button>
          </article>;
        })}
        {!filteredTopics.length && <div className="library-empty"><span className="empty-spark"><Icon name="search" size={22} /></span><h3>{topics.length ? "No topics match" : "Start your learning library"}</h3><p>{topics.length ? "Try a different search or category." : "Add a topic or question and schedule your first review."}</p>{!topics.length && <button className="primary-dark" onClick={onAddTopic}><Icon name="plus" size={18} /> Add topic</button>}</div>}
      </div>
    </section>
  );
}
