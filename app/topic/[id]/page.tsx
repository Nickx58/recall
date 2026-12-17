"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { AppHeader } from "@/components/app-header";
import { Icon } from "@/components/icons";
import { TopicNotes } from "@/components/topic-notes";
import { localFlashcards, localKarma, localReviewEvents, localTopics, saveLocalTopics } from "@/lib/local-storage";
import { supabase } from "@/lib/supabase";
import { formatDate } from "@/lib/schedule";
import type { Flashcard, KarmaEvent, ReviewEvent, Topic } from "@/lib/types";

export default function TopicDetailPage() {
  const params = useParams<{ id: string }>();
  const topicId = params.id;
  const [topic, setTopic] = useState<Topic | null>(null);
  const [events, setEvents] = useState<ReviewEvent[]>([]);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [karma, setKarma] = useState(0);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const saveNotes = async (notes: string) => {
    if (!topic) return false;
    try {
      if (supabase && user) {
        const { error: saveError } = await supabase.from("topics").update({ notes }).eq("id", topic.id).eq("user_id", user.id);
        if (saveError) return false;
      } else {
        saveLocalTopics(localTopics().map((item) => item.id === topic.id ? { ...item, notes } : item));
      }
      setTopic({ ...topic, notes });
      return true;
    } catch {
      return false;
    }
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      if (!supabase) {
        const found = localTopics().find((item) => item.id === topicId) ?? null;
        if (active) {
          setTopic(found);
          setEvents(localReviewEvents().filter((event) => event.topic_id === topicId));
          setCards(localFlashcards().filter((card) => card.topic_id === topicId));
          setKarma(localKarma().reduce((sum, event) => sum + event.points, 0));
          setLoading(false);
        }
        return;
      }

      try {
        const { data: authData, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!authData.user) {
          if (active) { setUser(null); setLoading(false); }
          return;
        }
        setUser(authData.user);
        const [topicResult, eventResult, cardResult, karmaResult] = await Promise.all([
          supabase.from("topics").select("id,name,category,notes,resource_url,difficulty,review_count,next_review,created_at").eq("id", topicId).eq("user_id", authData.user.id).maybeSingle(),
          supabase.from("review_events").select("id,topic_id,rating,reviewed_at").eq("topic_id", topicId).eq("user_id", authData.user.id).order("reviewed_at", { ascending: false }),
          supabase.from("flashcards").select("id,topic_id,front,back,due_date,review_count,created_at").eq("topic_id", topicId).eq("user_id", authData.user.id).order("created_at", { ascending: false }),
          supabase.from("karma_events").select("points").eq("user_id", authData.user.id),
        ]);
        if (topicResult.error) throw topicResult.error;
        if (eventResult.error) throw eventResult.error;
        if (cardResult.error) throw cardResult.error;
        if (active) {
          setTopic(topicResult.data as Topic | null);
          setEvents((eventResult.data ?? []) as ReviewEvent[]);
          setCards((cardResult.data ?? []) as Flashcard[]);
          setKarma(((karmaResult.data ?? []) as Pick<KarmaEvent, "points">[]).reduce((sum, event) => sum + event.points, 0));
        }
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "Could not load this topic.");
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [topicId]);

  return <main className="page-shell">
    <AppHeader user={user} karma={karma} onSignIn={() => { window.location.href = "/"; }} onSignOut={async () => { await supabase?.auth.signOut(); window.location.href = "/"; }} />
    <div className="page-content topic-detail-page">
      <Link className="back-link" href="/"><Icon name="arrow" size={15} /> Back to learning</Link>
      {loading ? <div className="detail-loading"><span className="loading-spinner" /> Loading topic…</div>
        : error ? <section className="surface detail-state"><h1>Could not load this topic</h1><p>{error}</p></section>
          : !user && supabase ? <section className="surface detail-state"><h1>Sign in to view your topic</h1><p>Your learning topics are private to your account.</p><Link href="/" className="primary-dark">Go to sign in</Link></section>
            : !topic ? <section className="surface detail-state"><h1>Topic not found</h1><p>This topic may have been deleted or belongs to another account.</p></section>
              : <>
                <section className="surface topic-detail-hero">
                  <p className="eyebrow">{topic.category} · {topic.difficulty} difficulty</p>
                  <h1>{topic.name}</h1>
                  <div className="topic-detail-stats"><span><strong>{topic.review_count}</strong> total revisions</span><span><strong>{cards.length}</strong> flashcards</span><span><strong>{events.length}</strong> review records</span></div>
                  {topic.resource_url && <a className="detail-resource" href={topic.resource_url} target="_blank" rel="noreferrer">Open problem link <Icon name="arrow" size={15} /></a>}
                </section>
                <TopicNotes value={topic.notes} onSave={saveNotes} />
                <section className="surface topic-detail-section"><div className="topic-detail-section-heading"><span className="detail-section-icon"><Icon name="calendar" size={18} /></span><div><h2>Revision history</h2><p>{topic.review_count} revisions completed</p></div></div>
                  {events.length ? <ol className="topic-history-list">{events.map((event) => <li key={event.id}><span className="history-rating">{event.rating}</span><time dateTime={event.reviewed_at}>{new Date(event.reviewed_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</time></li>)}</ol> : <p className="detail-muted">No review sessions recorded yet.</p>}
                </section>
                <section className="surface topic-detail-section"><div className="topic-detail-section-heading"><span className="detail-section-icon"><Icon name="spark" size={18} /></span><div><h2>Flashcards</h2><p>Cards created for this problem and their review progress.</p></div><span className="topic-count">{cards.length}</span></div>
                  {cards.length ? <div className="topic-flashcards">{cards.map((card) => <article className="topic-flashcard" key={card.id}><div><span className="eyebrow">QUESTION</span><h3>{card.front}</h3></div><div className="topic-flashcard-answer"><span className="eyebrow">ANSWER</span><p>{card.back}</p></div><footer><span>{card.review_count} {card.review_count === 1 ? "review" : "reviews"}</span><span>Next review {formatDate(card.due_date)}</span></footer></article>)}</div> : <p className="detail-muted">No flashcards have been created for this problem yet.</p>}
                </section>
              </>}
    </div>
  </main>;
}
