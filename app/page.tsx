"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { AppHeader } from "@/components/app-header";
import { DailyTasks } from "@/components/daily-tasks";
import { Dashboard } from "@/components/dashboard";
import { DueToday } from "@/components/due-today";
import { FlashcardStudio } from "@/components/flashcard-studio";
import { LandingPage } from "@/components/landing-page";
import { ReviewSession } from "@/components/review-session";
import { ScheduleView } from "@/components/schedule-view";
import { TopicForm } from "@/components/topic-form";
import { TopicLibrary } from "@/components/topic-library";
import { useToast } from "@/components/use-toast";
import { localFlashcards, localKarma, localReviewEvents, localTasks, localTopics, saveLocalFlashcards, saveLocalKarma, saveLocalReviewEvents, saveLocalTasks, saveLocalTopics } from "@/lib/local-storage";
import { addDays, getToday, nextInterval } from "@/lib/schedule";
import { supabase } from "@/lib/supabase";
import type { Difficulty, Flashcard, KarmaEvent, ReviewEvent, ReviewRating, StudyTask, Topic } from "@/lib/types";

type TopicInput = { name: string; category: string; notes: string; resource_url: string; difficulty: Difficulty };
type KarmaSource = KarmaEvent["source_type"];
type WorkspaceTab = "overview" | "due" | "schedule" | "topics" | "flashcards";

export default function HomePage() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [events, setEvents] = useState<ReviewEvent[]>([]);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [tasks, setTasks] = useState<StudyTask[]>([]);
  const [karmaEvents, setKarmaEvents] = useState<KarmaEvent[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [isTopicFormOpen, setTopicFormOpen] = useState(false);
  const [isReviewOpen, setReviewOpen] = useState(false);
  const [reviewFirstTopicId, setReviewFirstTopicId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("overview");
  const { message, showToast } = useToast();

  const loadWorkspace = useCallback(async (account: User) => {
    if (!supabase) return;
    try {
      const [topicResult, reviewResult, cardResult, taskResult, karmaResult] = await Promise.all([
        supabase.from("topics").select("id,name,category,notes,resource_url,difficulty,review_count,next_review,created_at").eq("user_id", account.id).order("created_at", { ascending: false }),
        supabase.from("review_events").select("id,topic_id,rating,reviewed_at").eq("user_id", account.id).order("reviewed_at", { ascending: false }).limit(500),
        supabase.from("flashcards").select("id,topic_id,front,back,due_date,review_count,created_at").eq("user_id", account.id).order("created_at", { ascending: false }),
        supabase.from("study_tasks").select("id,title,due_date,completed_at,created_at").eq("user_id", account.id).order("due_date", { ascending: true }),
        supabase.from("karma_events").select("id,source_type,source_id,due_date,points,awarded_at").eq("user_id", account.id).order("awarded_at", { ascending: false }),
      ]);
      if (topicResult.error) {
        showToast(`Could not load your topics: ${topicResult.error.message}`);
        return;
      }
      setTopics((topicResult.data ?? []) as Topic[]);
      setEvents((reviewResult.data ?? []) as ReviewEvent[]);
      setCards((cardResult.data ?? []) as Flashcard[]);
      setTasks((taskResult.data ?? []) as StudyTask[]);
      setKarmaEvents((karmaResult.data ?? []) as KarmaEvent[]);
      const optionalErrors = [reviewResult.error, cardResult.error, taskResult.error, karmaResult.error].filter(Boolean);
      if (optionalErrors.length) showToast(`Some learning features need the latest Supabase schema. Run supabase/schema.sql. ${optionalErrors[0]?.message}`);
    } catch (error) {
      showToast(`Could not connect to Supabase: ${error instanceof Error ? error.message : "Please try again."}`);
    }
  }, [showToast]);

  const loadLocalWorkspace = () => {
    setTopics(localTopics());
    setEvents(localReviewEvents());
    setCards(localFlashcards());
    setTasks(localTasks());
    setKarmaEvents(localKarma());
  };

  useEffect(() => {
    if (!supabase) {
      loadLocalWorkspace();
      setHydrated(true);
      return;
    }
    void supabase.auth.getUser().then(async ({ data, error }) => {
      if (error) showToast(`Could not check your sign-in: ${error.message}`);
      setUser(data.user);
      if (data.user) await loadWorkspace(data.user);
      else loadLocalWorkspace();
    }).catch((error: unknown) => {
      showToast(`Could not connect to Supabase: ${error instanceof Error ? error.message : "Please try again."}`);
      loadLocalWorkspace();
    }).finally(() => setHydrated(true));

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      const account = session?.user ?? null;
      setUser(account);
      if (account) window.setTimeout(() => void loadWorkspace(account), 0);
      else loadLocalWorkspace();
    });
    return () => authListener.subscription.unsubscribe();
  }, [loadWorkspace, showToast]);

  useEffect(() => {
    if (!hydrated || user) return;
    saveLocalTopics(topics);
    saveLocalReviewEvents(events);
    saveLocalFlashcards(cards);
    saveLocalTasks(tasks);
    saveLocalKarma(karmaEvents);
  }, [hydrated, user, topics, events, cards, tasks, karmaEvents]);

  const dueTopics = useMemo(() => topics.filter((topic) => topic.next_review <= getToday())
    .sort((a, b) => a.next_review.localeCompare(b.next_review)), [topics]);
  const reviewTopics = useMemo(() => reviewFirstTopicId
    ? [...dueTopics.filter((topic) => topic.id === reviewFirstTopicId), ...dueTopics.filter((topic) => topic.id !== reviewFirstTopicId)]
    : dueTopics, [dueTopics, reviewFirstTopicId]);
  const openReview = (topic?: Topic) => {
    setReviewFirstTopicId(topic?.id ?? null);
    setReviewOpen(true);
  };
  const karmaTotal = karmaEvents.reduce((total, event) => total + event.points, 0);

  const awardKarma = async (sourceType: KarmaSource, sourceId: string, dueDate: string) => {
    if (dueDate < getToday()) return;
    if (supabase && user) {
      try {
        const { data, error } = await supabase.from("karma_events").insert({
          user_id: user.id, source_type: sourceType, source_id: sourceId, due_date: dueDate, points: 10,
        }).select("id,source_type,source_id,due_date,points,awarded_at").single();
        if (error) {
          if (error.code !== "23505") showToast(`Work completed, but karma could not be recorded: ${error.message}`);
          return;
        }
        setKarmaEvents((current) => [data as KarmaEvent, ...current]);
      } catch (error) {
        showToast(`Work completed, but karma could not be recorded: ${error instanceof Error ? error.message : "Please try again."}`);
        return;
      }
      return;
    }
    const event: KarmaEvent = { id: crypto.randomUUID(), source_type: sourceType, source_id: sourceId, due_date: dueDate, points: 10, awarded_at: new Date().toISOString() };
    setKarmaEvents((current) => current.some((item) => item.source_type === sourceType && item.source_id === sourceId && item.due_date === dueDate) ? current : [event, ...current]);
  };

  const handleCreateTopic = async (input: TopicInput) => {
    const topic: Topic = { id: crypto.randomUUID(), ...input, review_count: 0, next_review: addDays(getToday(), 1), created_at: new Date().toISOString() };
    if (supabase && user) {
      try {
        const { data, error } = await supabase.from("topics").insert({ user_id: user.id, ...input, next_review: topic.next_review })
          .select("id,name,category,notes,resource_url,difficulty,review_count,next_review,created_at").single();
        if (error) { showToast(`Could not save your topic: ${error.message}`); return false; }
        setTopics((current) => [data as Topic, ...current]);
      } catch (error) {
        showToast(`Could not save your topic: ${error instanceof Error ? error.message : "Please try again."}`);
        return false;
      }
    } else setTopics((current) => [topic, ...current]);
    showToast("Topic added. Your first review is tomorrow.");
    return true;
  };

  const handleTopicReview = async (topic: Topic, rating: ReviewRating) => {
    const reviewCount = topic.review_count + 1;
    const nextReview = addDays(getToday(), nextInterval(reviewCount, rating));
    if (supabase && user) {
      try {
        const { error } = await supabase.from("topics").update({ review_count: reviewCount, next_review: nextReview }).eq("id", topic.id).eq("user_id", user.id);
        if (error) { showToast(`Could not save your review: ${error.message}`); return false; }
        const { error: eventError } = await supabase.from("review_events").insert({ user_id: user.id, topic_id: topic.id, rating });
        if (eventError) showToast(`Review date saved, but activity could not be recorded: ${eventError.message}`);
      } catch (error) {
        showToast(`Could not save your review: ${error instanceof Error ? error.message : "Please try again."}`);
        return false;
      }
    }
    setEvents((current) => [{ id: crypto.randomUUID(), topic_id: topic.id, rating, reviewed_at: new Date().toISOString() }, ...current]);
    setTopics((current) => current.map((item) => item.id === topic.id ? { ...item, review_count: reviewCount, next_review: nextReview } : item));
    await awardKarma("topic", topic.id, topic.next_review);
    return true;
  };

  const handleCreateTask = async (title: string, dueDate: string) => {
    const task: StudyTask = { id: crypto.randomUUID(), title, due_date: dueDate, completed_at: null, created_at: new Date().toISOString() };
    if (supabase && user) {
      try {
        const { data, error } = await supabase.from("study_tasks").insert({ user_id: user.id, title, due_date: dueDate }).select("id,title,due_date,completed_at,created_at").single();
        if (error) { showToast(`Could not save task: ${error.message}`); return false; }
        setTasks((current) => [data as StudyTask, ...current]);
      } catch (error) {
        showToast(`Could not save task: ${error instanceof Error ? error.message : "Please try again."}`);
        return false;
      }
    } else setTasks((current) => [task, ...current]);
    showToast("Reminder added.");
    return true;
  };

  const handleToggleTask = async (task: StudyTask) => {
    const completedAt = task.completed_at ? null : new Date().toISOString();
    if (supabase && user) {
      try {
        const { error } = await supabase.from("study_tasks").update({ completed_at: completedAt }).eq("id", task.id).eq("user_id", user.id);
        if (error) { showToast(`Could not update task: ${error.message}`); return; }
      } catch (error) {
        showToast(`Could not update task: ${error instanceof Error ? error.message : "Please try again."}`);
        return;
      }
    }
    setTasks((current) => current.map((item) => item.id === task.id ? { ...item, completed_at: completedAt } : item));
    if (completedAt) await awardKarma("task", task.id, task.due_date);
  };

  const handleDeleteTask = async (task: StudyTask) => {
    if (supabase && user) {
      try {
        const { error } = await supabase.from("study_tasks").delete().eq("id", task.id).eq("user_id", user.id);
        if (error) { showToast(`Could not delete task: ${error.message}`); return; }
      } catch (error) {
        showToast(`Could not delete task: ${error instanceof Error ? error.message : "Please try again."}`);
        return;
      }
    }
    setTasks((current) => current.filter((item) => item.id !== task.id));
  };

  const handleGenerateCards = async (topicId: string) => {
    if (!supabase || !user) { showToast("Sign in to generate and sync AI flashcards."); return false; }
    let session;
    try { ({ data: { session } } = await supabase.auth.getSession()); }
    catch (error) { showToast(`Could not verify your session: ${error instanceof Error ? error.message : "Please sign in again."}`); return false; }
    if (!session?.access_token) { showToast("Your session expired. Sign in again."); return false; }
    try {
      const response = await fetch("/api/flashcards/generate", {
        method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ topicId }),
      });
      const result = await response.json() as { cards?: { front: string; back: string }[]; error?: string };
      if (!response.ok || !result.cards?.length) { showToast(result.error || "Could not generate flashcards."); return false; }
      const rows = result.cards.map((card) => ({ user_id: user.id, topic_id: topicId, front: card.front, back: card.back, due_date: getToday() }));
      const { data, error } = await supabase.from("flashcards").insert(rows).select("id,topic_id,front,back,due_date,review_count,created_at");
      if (error) { showToast(`Could not save flashcards: ${error.message}`); return false; }
      setCards((current) => [...(data as Flashcard[]), ...current]);
      showToast(`${data.length} flashcards are ready to study.`);
      return true;
    } catch (error) {
      showToast(`Could not generate flashcards: ${error instanceof Error ? error.message : "Please try again."}`);
      return false;
    }
  };

  const handleFlashcardReview = async (card: Flashcard, rating: ReviewRating) => {
    const reviewCount = card.review_count + 1;
    const nextDue = addDays(getToday(), nextInterval(reviewCount, rating));
    if (supabase && user) {
      try {
        const { error } = await supabase.from("flashcards").update({ review_count: reviewCount, due_date: nextDue }).eq("id", card.id).eq("user_id", user.id);
        if (error) { showToast(`Could not save card review: ${error.message}`); return false; }
      } catch (error) {
        showToast(`Could not save card review: ${error instanceof Error ? error.message : "Please try again."}`);
        return false;
      }
    }
    setCards((current) => current.map((item) => item.id === card.id ? { ...item, review_count: reviewCount, due_date: nextDue } : item));
    await awardKarma("flashcard", card.id, card.due_date);
    return true;
  };

  const handleDeleteCard = async (card: Flashcard) => {
    if (supabase && user) {
      try {
        const { error } = await supabase.from("flashcards").delete().eq("id", card.id).eq("user_id", user.id);
        if (error) { showToast(`Could not delete flashcard: ${error.message}`); return; }
      } catch (error) {
        showToast(`Could not delete flashcard: ${error instanceof Error ? error.message : "Please try again."}`);
        return;
      }
    }
    setCards((current) => current.filter((item) => item.id !== card.id));
  };

  const handleDeleteTopic = async (topic: Topic) => {
    if (supabase && user) {
      const { error } = await supabase.from("topics").delete().eq("id", topic.id).eq("user_id", user.id);
      if (error) { showToast(`Could not delete your topic: ${error.message}`); return; }
    }
    setTopics((current) => current.filter((item) => item.id !== topic.id));
    setCards((current) => current.filter((item) => item.topic_id !== topic.id));
    showToast("Topic removed.");
  };

  const handleGoogleSignIn = async () => {
    if (!supabase) { showToast("Add the Supabase URL and publishable key to enable Google sign-in."); return; }
    try {
      const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: window.location.origin } });
      if (error) showToast(`Google sign-in failed: ${error.message}`);
    } catch (error) { showToast(`Google sign-in failed: ${error instanceof Error ? error.message : "Please try again."}`); }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    try {
      const { error } = await supabase.auth.signOut();
      if (error) showToast(`Could not sign out: ${error.message}`);
    } catch (error) { showToast(`Could not sign out: ${error instanceof Error ? error.message : "Please try again."}`); }
  };

  if (supabase && !hydrated) return <main className="page-shell"><div className="app-loading"><span className="loading-spinner" /> Preparing your learning space…</div></main>;
  if (supabase && !user) return <><LandingPage onSignIn={handleGoogleSignIn} configured={Boolean(supabase)} /><div className={`toast ${message ? "toast-visible" : ""}`} role="status" aria-live="polite">{message}</div></>;

  return <main className="page-shell">
    <AppHeader user={user} karma={karmaTotal} onSignIn={handleGoogleSignIn} onSignOut={handleSignOut} />
    <div className="page-content">
      <nav className="workspace-tabs" aria-label="Learning sections">
        {([ ["overview", "Overview"], ["due", `Due today${dueTopics.length ? ` · ${dueTopics.length}` : ""}`], ["schedule", "Schedule"], ["topics", "My learning"], ["flashcards", "Flashcards"] ] as [WorkspaceTab, string][]).map(([tab, label]) => <button key={tab} type="button" className={`workspace-tab ${activeTab === tab ? "active" : ""}`} aria-current={activeTab === tab ? "page" : undefined} onClick={() => setActiveTab(tab)}>{label}</button>)}
      </nav>
      {activeTab === "overview" && <>
        <Dashboard topics={topics} dueTopics={dueTopics} events={events} ready={hydrated} onStartReview={() => setReviewOpen(true)} onAddTopic={() => setTopicFormOpen(true)} onViewSchedule={() => setActiveTab("schedule")} />
        <DailyTasks tasks={tasks} onCreate={handleCreateTask} onToggle={handleToggleTask} onDelete={handleDeleteTask} />
      </>}
      {activeTab === "due" && <DueToday topics={topics} events={events} onComplete={(topic) => handleTopicReview(topic, "good")} onStartReview={() => openReview()} />}
      {activeTab === "schedule" && <ScheduleView topics={topics} />}
      {activeTab === "topics" && <TopicLibrary topics={topics} onAddTopic={() => setTopicFormOpen(true)} onDeleteTopic={handleDeleteTopic} />}
      {activeTab === "flashcards" && <FlashcardStudio topics={topics} cards={cards} onGenerate={handleGenerateCards} onReview={handleFlashcardReview} onDelete={handleDeleteCard} />}
    </div>
    {isTopicFormOpen && <TopicForm onClose={() => setTopicFormOpen(false)} onCreate={handleCreateTopic} />}
    {isReviewOpen && <ReviewSession topics={reviewTopics} onClose={() => { setReviewOpen(false); setReviewFirstTopicId(null); }} onReview={handleTopicReview} />}
    <div className={`toast ${message ? "toast-visible" : ""}`} role="status" aria-live="polite">{message}</div>
  </main>;
}
