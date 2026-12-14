"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { formatDate, getToday } from "@/lib/schedule";
import type { StudyTask } from "@/lib/types";

type Props = { tasks: StudyTask[]; onCreate: (title: string, dueDate: string) => Promise<boolean>; onToggle: (task: StudyTask) => void; onDelete: (task: StudyTask) => void };

export function DailyTasks({ tasks, onCreate, onToggle, onDelete }: Props) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState(getToday());
  const [saving, setSaving] = useState(false);
  const visibleTasks = useMemo(() => [...tasks].sort((a, b) => Number(Boolean(a.completed_at)) - Number(Boolean(b.completed_at)) || a.due_date.localeCompare(b.due_date)), [tasks]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = title.trim();
    if (!cleaned || saving) return;
    setSaving(true);
    const created = await onCreate(cleaned, dueDate);
    setSaving(false);
    if (created) setTitle("");
  };

  return <section className="surface todo-card" aria-labelledby="todo-title"><div className="section-title-row"><div><h2 id="todo-title">To-dos &amp; reminders</h2><p className="section-hint">Small steps count. Finish on time to earn karma.</p></div><span className="count-badge todo-count">{visibleTasks.filter((task) => !task.completed_at).length} open</span></div>
    <form className="todo-form" onSubmit={submit}><input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} placeholder="Add a task or reminder for today…" aria-label="New task" required /><input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} aria-label="Task due date" /><button className="primary-dark" type="submit" disabled={saving || !title.trim()}><Icon name="plus" size={17} /> Add</button></form>
    <ul className="todo-list">{visibleTasks.map((task) => <li key={task.id} className={task.completed_at ? "todo-done" : ""}><button className="todo-check" onClick={() => onToggle(task)} aria-label={task.completed_at ? `Reopen ${task.title}` : `Complete ${task.title}`}><Icon name="check" size={17} /></button><span className="todo-title">{task.title}</span><span className="todo-due">{task.completed_at ? "Done" : task.due_date < getToday() ? "Overdue" : task.due_date === getToday() ? "Today" : formatDate(task.due_date)}</span><button className="todo-delete" onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`}><Icon name="close" size={16} /></button></li>)}</ul>
    {!visibleTasks.length && <p className="todo-empty">Nothing due today. Add a reminder above to keep your day on track.</p>}
  </section>;
}
