"use client";

import type { User } from "@supabase/supabase-js";
import { Icon } from "@/components/icons";
import { ProfileMenu } from "@/components/profile-menu";

type Props = { user: User | null; karma: number; onSignIn: () => void; onSignOut: () => void };

export function AppHeader({ user, karma, onSignIn, onSignOut }: Props) {
  return (
    <header className="app-header">
      <a className="brand" href="#top" aria-label="Recall home"><span className="brand-icon"><Icon name="brain" size={25} /></span><span>Recall</span></a>
      <div className="header-right">
        <button className="notification-button" onClick={() => window.document.getElementById("today-title")?.scrollIntoView({ behavior: "smooth", block: "center" })} aria-label="Go to today’s reviews"><Icon name="bell" size={21} /></button>
        {user ? <ProfileMenu user={user} karma={karma} onSignOut={onSignOut} /> : <button className="profile-avatar" onClick={onSignIn} title="Sign in with Google" aria-label="Sign in with Google">R</button>}
      </div>
    </header>
  );
}
