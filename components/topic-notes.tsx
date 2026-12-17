"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";

type Props = { value: string; onSave: (notes: string) => Promise<boolean> };
const languages = ["javascript", "typescript", "python", "java", "cpp", "sql", "bash"];
const keywords = new Set("const let var function return if else for while do break continue class extends new this import from export default async await try catch throw true false null undefined def lambda in and or not None print public private static void int long boolean String new package SELECT FROM WHERE JOIN INSERT UPDATE DELETE".split(" "));

function renderHighlighted(code: string) {
  const tokens = code.split(/(\/\/[^\n]*|#[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|\b(?:const|let|var|function|return|if|else|for|while|do|break|continue|class|extends|new|this|import|from|export|default|async|await|try|catch|throw|true|false|null|undefined|def|lambda|in|and|or|not|None|print|public|private|static|void|int|long|boolean|String|package|SELECT|FROM|WHERE|JOIN|INSERT|UPDATE|DELETE)\b|\b\d+(?:\.\d+)?\b)/g);
  return tokens.map((token, index) => {
    if (!token) return null;
    let className = "";
    if (/^(\/\/|#)/.test(token)) className = "code-token-comment";
    else if (/^["'`]/.test(token)) className = "code-token-string";
    else if (/^\d/.test(token)) className = "code-token-number";
    else if (keywords.has(token)) className = "code-token-keyword";
    return className ? <span className={className} key={index}>{token}</span> : token;
  });
}

function renderNotes(value: string) {
  const segments = value.split(/```([\w+-]*)\n([\s\S]*?)```/g);
  const output = [];
  for (let index = 0; index < segments.length; index += 1) {
    if (index % 3 === 0) {
      if (segments[index]) output.push(<p className="topic-note-text" key={`text-${index}`}>{segments[index]}</p>);
    } else if (index % 3 === 1) {
      const language = segments[index] || "code";
      const code = segments[index + 1] || "";
      output.push(<div className="highlighted-note-code" key={`code-${index}`}><span className="highlighted-code-language">{language}</span><pre><code>{renderHighlighted(code)}</code></pre></div>);
      index += 1;
    }
  }
  return output;
}

export function TopicNotes({ value, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const [noteDraft, setNoteDraft] = useState(value);
  const [codeDraft, setCodeDraft] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (!editing) setNoteDraft(value); }, [value, editing]);

  const save = async () => {
    if (saving) return;
    const codeBlock = codeDraft.trim() ? `\n\n\`\`\`${language}\n${codeDraft.trim()}\n\`\`\`` : "";
    const notes = `${noteDraft.trim()}${codeBlock}`.trim();
    setSaving(true);
    setError("");
    const success = await onSave(notes);
    setSaving(false);
    if (success) { setEditing(false); setCodeDraft(""); }
    else setError("Could not save these notes. Please try again.");
  };

  return <section className="surface topic-detail-section" aria-labelledby="topic-notes-title">
    <div className="topic-detail-section-heading"><span className="detail-section-icon"><Icon name="book" size={18} /></span><div><h2 id="topic-notes-title">Your notes</h2><p>Notes and solution reminders saved for this problem.</p></div>
      {!editing && <button className="notes-edit-button" onClick={() => { setNoteDraft(value); setEditing(true); }}><Icon name={value ? "spark" : "plus"} size={15} /> {value ? "Edit notes" : "Add notes"}</button>}
    </div>
    {editing ? <div className="notes-editor">
      <label className="field-label" htmlFor="topic-note-draft">Problem notes</label>
      <textarea id="topic-note-draft" className="text-input notes-input" value={noteDraft} onChange={(event) => setNoteDraft(event.target.value)} placeholder="Write your approach, reminders, or solution notes…" />
      <div className="code-editor-heading"><div><strong>Code snippet</strong><span>Optional · highlighted preview</span></div><label>Language<select className="text-input select-input" value={language} onChange={(event) => setLanguage(event.target.value)}>{languages.map((item) => <option key={item} value={item}>{item}</option>)}</select></label></div>
      <textarea className="text-input code-editor-input" value={codeDraft} onChange={(event) => setCodeDraft(event.target.value)} spellCheck={false} aria-label="Code snippet" placeholder="Paste or write a code snippet…" />
      {codeDraft && <div className="code-preview"><span className="highlighted-code-language">Preview · {language}</span><pre><code>{renderHighlighted(codeDraft)}</code></pre></div>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="notes-editor-actions"><button className="secondary-button" onClick={() => { setEditing(false); setCodeDraft(""); setError(""); }}>Cancel</button><button className="primary-dark" onClick={() => void save()} disabled={saving}>{saving ? "Saving…" : "Save notes"}</button></div>
    </div> : <div className={`topic-notes-content ${value ? "" : "detail-muted"}`}>{value ? renderNotes(value) : "No notes have been added for this topic yet."}</div>}
  </section>;
}
