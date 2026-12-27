import { Activity, LayoutDashboard, Puzzle, Settings, type LucideIcon } from "lucide-react";
import { SKILLS_META } from "@/lib/product/skills";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  match: (pathname: string) => boolean;
  /** Present on training pages: colors the icon. */
  skillClass?: string;
}

export interface NavGroup {
  id: string;
  label: string | null;
  items: NavItem[];
}

const under = (href: string) => (p: string) => p === href || p.startsWith(`${href}/`);

export const HOME_ITEM: NavItem = { href: "/app", label: "Home", icon: LayoutDashboard, match: under("/app") };
export const PUZZLE_ITEM: NavItem = {
  href: "/daily-puzzle",
  label: "Daily puzzle",
  icon: Puzzle,
  match: under("/daily-puzzle"),
};
export const STATS_ITEM: NavItem = { href: "/progress", label: "Statistics", icon: Activity, match: under("/progress") };
export const SETTINGS_ITEM: NavItem = { href: "/settings", label: "Settings", icon: Settings, match: under("/settings") };

export const SKILL_ITEMS: NavItem[] = SKILLS_META.map((s) => ({
  href: s.href,
  label: s.name,
  icon: s.icon,
  match: under(s.href),
  skillClass: s.className,
}));

export const NAV_GROUPS: NavGroup[] = [
  { id: "home", label: null, items: [HOME_ITEM, PUZZLE_ITEM] },
  { id: "train", label: "Train", items: SKILL_ITEMS },
  { id: "you", label: "You", items: [STATS_ITEM, SETTINGS_ITEM] },
];
