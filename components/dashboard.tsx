"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";
import { calculateRetention, calculateStreak, lastSevenDays } from "@/lib/metrics";
import { getToday } from "@/lib/schedule";
import type { ReviewEvent, Topic } from "@/lib/types";

type Props = { topics: Topic[]; dueTopics: Topic[]; events: ReviewEvent[]; ready: boolean; onStartReview: () => void; onAddTopic: () => void; onViewSchedule: () => void };

export function Dashboard({ topics, dueTopics, events, ready, onStartReview, onAddTopic, onViewSchedule }: Props) {
  const retention = calculateRetention(events);
  const activity = ready ? lastSevenDays(events) : [];
  const maxActivity = Math.max(1, ...activity.map((day) => day.count));
  const today = getToday();
  const weekCount = activity.reduce((total, day) => total + day.count, 0);
  const [dateLabel, setDateLabel] = useState("YOUR DAILY LEARNING PLAN");
  const [greeting, setGreeting] = useState("Good morning!");
  useEffect(() => {
    const now = new Date();
    const hour = now.getHours();
    setGreeting(hour < 12 ? "Good morning!" : hour < 18 ? "Good afternoon!" : "Good evening!");
    setDateLabel(now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" }).toUpperCase());
  }, []);

  return (
    <section className="dashboard-section" aria-labelledby="greeting-title">
      <div className="welcome-block">
        <p className="eyebrow">{dateLabel}</p>
        <h1 id="greeting-title">{greeting} <span aria-hidden="true">👋</span></h1>
        <p className="welcome-subtitle">Ready to strengthen what you&apos;ve learned?</p>
      </div>

      <div className="stat-grid">
        <StatCard icon="calendar" tone="blue" value={dueTopics.length} label="Due today" />
        <StatCard icon="book" tone="green" value={topics.length} label="Total topics" />
        <StatCard icon="flame" tone="orange" value={calculateStreak(events)} label="Day streak" />
        <StatCard icon="check" tone="purple" value={retention === null ? "—" : `${retention}%`} label="Retention rate" />
      </div>

      <section className="surface today-card" aria-labelledby="today-title">
        <div className="section-title-row"><h2 id="today-title">Today&apos;s revision</h2><span className="count-badge">{dueTopics.length} pending</span></div>
        {dueTopics.length ? <div className="today-list">
          {dueTopics.slice(0, 3).map((topic) => {
            const overdue = topic.next_review < today;
            return <article className="today-topic" key={topic.id}>
              <div><h3><Link className="topic-detail-link" href={`/topic/${topic.id}`}>{topic.name}</Link></h3><p>{topic.category} <span>·</span> {topic.review_count} {topic.review_count === 1 ? "review" : "reviews"} completed</p></div>
              <span className={`status-pill ${overdue ? "status-overdue" : "status-due"}`}>{overdue ? "Overdue" : "Due today"}</span>
            </article>;
          })}
          {dueTopics.length > 3 && <p className="more-due">And {dueTopics.length - 3} more ready for review</p>}
          <button className="primary-dark full-button" onClick={onStartReview}>Start revision session <Icon name="arrow" size={19} /></button>
        </div> : <div className="empty-today"><span className="empty-spark"><Icon name="spark" size={22} /></span><div><strong>You&apos;re all caught up</strong><p>{topics.length ? "Your next review is already scheduled." : "Add your first topic and we’ll plan your reviews."}</p></div><button className="text-button" onClick={topics.length ? onViewSchedule : onAddTopic}>{topics.length ? "View schedule" : "Add topic"} <Icon name="arrow" size={15} /></button></div>}
      </section>

      <section className="surface progress-card" aria-labelledby="progress-title">
        <div className="section-title-row"><h2 id="progress-title">Your learning progress</h2><span className="week-total">{weekCount} reviews this week</span></div>
        <div className="activity-chart" role="img" aria-label={`Review activity for the last seven days: ${weekCount} reviews`}>
          {activity.map((day, index) => <div className="activity-day" key={`${day.label}-${index}`}><div className="bar-track"><div className="bar-fill" style={{ height: `${day.count ? Math.max(8, (day.count / maxActivity) * 100) : 0}%` }} /></div><span>{day.label}</span></div>)}
        </div>
        <div className="progress-caption"><span><i className="legend-dot" /> Reviews completed in the last 7 days</span><strong>{weekCount}</strong></div>
      </section>
    </section>
  );
}

function StatCard({ icon, tone, value, label }: { icon: "calendar" | "book" | "flame" | "check"; tone: string; value: number | string; label: string }) {
  return <article className="stat-card"><span className={`stat-icon stat-${tone}`}><Icon name={icon} size={22} /></span><strong className="stat-value">{value}</strong><span className="stat-label">{label}</span></article>;
}
