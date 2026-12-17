"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/icons";
import { addDays, formatDate, getToday } from "@/lib/schedule";
import type { Topic } from "@/lib/types";

export function ScheduleView({ topics }: { topics: Topic[] }) {
  const today = getToday();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = addDays(today, index);
    const dayTopics = topics.filter((topic) => (topic.next_review <= today ? today : topic.next_review) === date)
      .sort((a, b) => a.name.localeCompare(b.name));
    return { date, index, topics: dayTopics };
  });
  const [activeIndex, setActiveIndex] = useState(0);
  const activeDay = days[activeIndex];

  return <section className="surface schedule-page" aria-labelledby="schedule-title">
    <div className="schedule-page-heading"><div><p className="eyebrow">YOUR UPCOMING REVIEWS</p><h1 id="schedule-title">Next 7 days</h1><p>Problems scheduled for each day, including overdue reviews today.</p></div><span className="topic-count">{topics.filter((topic) => topic.next_review <= addDays(today, 6)).length} reviews</span></div>
    <div className="schedule-tabs" role="tablist" aria-label="Review day">
      {days.map((day) => <button key={day.date} type="button" role="tab" id={`schedule-tab-${day.index}`} aria-selected={day.index === activeIndex} aria-controls="schedule-day-panel" className={`schedule-tab ${day.index === activeIndex ? "active" : ""}`} onClick={() => setActiveIndex(day.index)}>
        <span>{day.index === 0 ? "Today" : day.index === 1 ? "Tomorrow" : new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "short" })}</span><time dateTime={day.date}>{new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" })}</time><small>{day.topics.length}</small>
      </button>)}
    </div>
    <section className="schedule-day schedule-day-panel" id="schedule-day-panel" role="tabpanel" aria-labelledby={`schedule-tab-${activeDay.index}`}>
      <div className="schedule-day-heading"><div><h2>{activeDay.index === 0 ? "Today" : activeDay.index === 1 ? "Tomorrow" : new Date(`${activeDay.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "long" })}</h2><time dateTime={activeDay.date}>{formatDate(activeDay.date)}</time></div><span>{activeDay.topics.length} {activeDay.topics.length === 1 ? "problem" : "problems"}</span></div>
      {activeDay.topics.length ? <ul>{activeDay.topics.map((topic) => <li key={topic.id}><Link href={`/topic/${topic.id}`}><span>{topic.name}</span><small>{topic.category} · {topic.review_count} {topic.review_count === 1 ? "review" : "reviews"}</small><Icon name="arrow" size={15} /></Link></li>)}</ul> : <p className="schedule-day-empty">No reviews scheduled</p>}
    </section>
  </section>;
}
