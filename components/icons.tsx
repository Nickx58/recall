import type { ReactNode, SVGProps } from "react";

type IconName = "brain" | "bell" | "calendar" | "book" | "flame" | "check" | "search" | "plus" | "arrow" | "close" | "clock" | "spark" | "chevron" | "trash" | "logout";

const paths: Record<IconName, ReactNode> = {
  brain: <><path d="M12 18V5"/><path d="M15.5 13.5c2.2 0 3.5-1.5 3.5-3.5a3.5 3.5 0 0 0-3.5-3.5A3.5 3.5 0 0 0 12 3a3.5 3.5 0 0 0-3.5 3.5A3.5 3.5 0 0 0 5 10c0 2 1.3 3.5 3.5 3.5"/><path d="M8.5 13.5A3.5 3.5 0 0 0 8 20h1a3 3 0 0 0 3-3"/><path d="M15.5 13.5A3.5 3.5 0 0 1 16 20h-1a3 3 0 0 1-3-3"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 15l2 2 5-5"/></>,
  book: <><path d="M12 7v14M3 18V5a2 2 0 0 1 2-2h3a4 4 0 0 1 4 4 4 4 0 0 1 4-4h3a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2h-4a3 3 0 0 0-3 2 3 3 0 0 0-3-2H5a2 2 0 0 1-2-2Z"/></>,
  flame: <><path d="M8.5 14.5c0 2 1.5 3.5 3.5 3.5s3.5-1.5 3.5-3.5c0-1.5-.8-2.7-2.4-4.2-.1 1.2-.5 1.8-1.1 2.2 0-3.7-2.1-6.1-4-7.5.3 2.4-2.5 4.3-2.5 8.1A6 6 0 0 0 12 21a6 6 0 0 0 6-6c0-2.5-1.2-4.7-3.3-6.7"/></>,
  check: <><circle cx="12" cy="12" r="9"/><path d="m8 12 2.5 2.5L16 9"/></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
  plus: <><path d="M12 5v14M5 12h14"/></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
  close: <><path d="m18 6-12 12M6 6l12 12"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/></>,
  chevron: <><path d="m7 10 5 5 5-5"/></>,
  trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6"/></>,
  logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
};

export function Icon({ name, size = 20, ...props }: SVGProps<SVGSVGElement> & { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
