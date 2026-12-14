"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { Icon } from "@/components/icons";

export function ProfileMenu({ user, karma, onSignOut }: { user: User; karma: number; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const initial = user.user_metadata?.full_name?.[0] ?? user.email?.[0] ?? "R";
  const name = user.user_metadata?.full_name ?? user.email ?? "Recall learner";

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => { if (!menuRef.current?.contains(event.target as Node)) setOpen(false); };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("pointerdown", onPointerDown); document.removeEventListener("keydown", onKeyDown); };
  }, [open]);

  return <div className="profile-menu-wrap" ref={menuRef}>
    <button className="profile-avatar" onClick={() => setOpen((current) => !current)} aria-haspopup="menu" aria-expanded={open} aria-label="Open profile menu">{initial.toUpperCase()}</button>
    {open && <div className="profile-popover" role="menu"><div className="profile-summary"><span className="profile-large-avatar">{initial.toUpperCase()}</span><span><strong>{name}</strong><small>{user.email}</small></span></div><div className="karma-summary"><span className="karma-symbol">✦</span><span><strong>{karma} karma</strong><small>+10 for each item completed by its due date</small></span><Icon name="arrow" size={17} /></div><button className="profile-logout" role="menuitem" onClick={onSignOut}><Icon name="logout" size={17} /> Sign out</button></div>}
  </div>;
}
