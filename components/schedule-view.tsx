"use client";

import Link from "next/link";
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

  return <section className="surface schedule-page" aria-labelledby="schedule-title">
    <div className="schedule-page-heading"><div><p className="eyebrow">YOUR UPCOMING REVIEWS</p><h1 id="schedule-title">Next 7 days</h1><p>Problems scheduled for each day, including overdue reviews today.</p></div><span className="topic-count">{topics.filter((topic) => topic.next_review <= addDays(today, 6)).length} reviews</span></div>
    <div className="schedule-days">{days.map((day) => <section className="schedule-day" key={day.date} aria-label={`${day.index === 0 ? "Today" : formatDate(day.date)} reviews`}>
      <div className="schedule-day-heading"><div><h2>{day.index === 0 ? "Today" : day.index === 1 ? "Tomorrow" : new Date(`${day.date}T12:00:00`).toLocaleDateString(undefined, { weekday: "long" })}</h2><time dateTime={day.date}>{formatDate(day.date)}</time></div><span>{day.topics.length} {day.topics.length === 1 ? "problem" : "problems"}</span></div>
      {day.topics.length ? <ul>{day.topics.map((topic) => <li key={topic.id}><Link href={`/topic/${topic.id}`}><span>{topic.name}</span><small>{topic.category} · {topic.review_count} {topic.review_count === 1 ? "review" : "reviews"}</small><Icon name="arrow" size={15} /></Link></li>)}</ul> : <p className="schedule-day-empty">No reviews scheduled</p>}
    </section>)}</div>
  </section>;
}
