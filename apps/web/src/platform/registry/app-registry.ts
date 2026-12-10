import { useQuery } from "@tanstack/react-query";
import type { ComponentType } from "react";
import {
  LayoutDashboard,
  ListTodo,
  Users,
  ClipboardCheck,
  ListChecks,
  Target,
  FileText,
  Sparkles,
  Trophy,
  Settings,
  AppWindow,
  Building,
  Building2,
  ShieldCheck,
  UserCog,
  KeyRound,
  Flag,
  ScrollText,
  HardDrive,
  Activity,
  Receipt,
  CreditCard,
  FileSignature,
  SquareKanban,
  LayoutTemplate,
  Network,
} from "lucide-react";
import { api } from "@/shared/lib/api";
import { flags } from "@/shared/lib/flags";
import { isAuthenticated } from "@/platform/auth/auth";

// Frontend view of the platform Application SDK. Mirrors the backend manifest exactly; the
// backend (`GET /platform/applications`) is the source of truth. Nothing here is
// app-specific - adding a new application requires no change to this file except (rarely)
// a new icon.

export enum ApplicationStatus {
  ACTIVE = "ACTIVE",
  DISABLED = "DISABLED",
  MAINTENANCE = "MAINTENANCE",
  EXPERIMENTAL = "EXPERIMENTAL",
  COMING_SOON = "COMING_SOON",
}

export type ApplicationCategory =
  | "platform"
  | "operations"
  | "engineering"
  | "productivity"
  | "sales"
  | "finance"
  | "people"
  | "support"
  | "ai";

export const CATEGORY_LABELS: Record<ApplicationCategory, string> = {
  platform: "Platform",
  operations: "Operations",
  engineering: "Engineering",
  productivity: "Productivity",
  sales: "Sales",
  finance: "Finance",
  people: "People",
  support: "Support",
  ai: "AI",
};

/** A "+" shortcut beside a nav item; the target page opens its create flow from `path`. */
export interface AppNavActionMeta {
  label: string;
  path: string;
  /** Only offered to organization admins (OWNER/ADMIN). */
  adminOnly?: boolean;
}

export interface AppNavItemMeta {
  label: string;
  path: string;
  icon: string;
  exact?: boolean;
  /**
   * Key of the app that owns this page when it's listed outside that app's nav (Workspace →
   * People belongs to Agile Workspace). Hidden when the caller can't open that app.
   */
  application?: string;
  action?: AppNavActionMeta;
}

export interface ApplicationManifest {
  id: string;
  key: string;
  name: string;
  description: string;
  icon: string;
  category: ApplicationCategory;
  order: number;
  routePrefix: string;
  version: string;
  owner: string;
  featureFlag?: string;
  /** Set when the org's plan doesn't include this app (it's listed, but locked). */
  lockedByPlan?: { feature: string; upgradeTo: "FREE" | "TEAM" | "BUSINESS" };
  requiresSuperAdmin?: boolean;
  minimumPlatformRole?: "SUPER_ADMIN" | null;
  status: ApplicationStatus;
  showInLauncher?: boolean;
  navigation: AppNavItemMeta[];
  permissions: string[];
  dependencies: string[];
  events: string[];
  aiTools: string[];
}

type IconComponent = ComponentType<{ className?: string }>;

const ICONS: Record<string, IconComponent> = {
  LayoutDashboard,
  ListTodo,
  Users,
  ClipboardCheck,
  ListChecks,
  Target,
  FileText,
  Sparkles,
  Trophy,
  Settings,
  Building,
  Building2,
  ShieldCheck,
  UserCog,
  KeyRound,
  Flag,
  ScrollText,
  HardDrive,
  Activity,
  Receipt,
  CreditCard,
  FileSignature,
  SquareKanban,
  LayoutTemplate,
  Network,
};

export function iconFor(name: string): IconComponent {
  return ICONS[name] ?? AppWindow;
}

/** Platform chrome (Settings) - always present, never a launcher card. */
export function isPlatformNav(manifest: ApplicationManifest): boolean {
  return manifest.showInLauncher === false;
}

/** A launchable application (appears in the launcher and owns a route prefix). */
export function isLaunchable(manifest: ApplicationManifest): boolean {
  return manifest.showInLauncher !== false;
}

export interface NavItem {
  to: string;
  label: string;
  icon: IconComponent;
  exact?: boolean;
  application?: string;
  action?: { label: string; to: string; adminOnly?: boolean };
}

export interface NavGroup {
  group: string;
  items: NavItem[];
}

/**
 * Group the given apps' nav items, preserving `order`. The active app's own items get no
 * heading (`group: ""`) - the app switcher already names it. Platform chrome is headed by
 * its own name ("Workspace"); any other app by its category label.
 */
export function buildNavGroups(
  apps: ApplicationManifest[],
  active?: ApplicationManifest | null,
): NavGroup[] {
  const groups: NavGroup[] = [];
  const byGroup = new Map<string, NavGroup>();

  for (const app of [...apps].sort((a, b) => a.order - b.order)) {
    const label =
      app.key === active?.key
        ? ""
        : isPlatformNav(app)
          ? app.name
          : (CATEGORY_LABELS[app.category] ?? app.category);
    let group = byGroup.get(label);
    if (!group) {
      group = { group: label, items: [] };
      byGroup.set(label, group);
      groups.push(group);
    }
    for (const item of app.navigation) {
      group.items.push({
        to: item.path,
        label: item.label,
        icon: iconFor(item.icon),
        exact: item.exact,
        application: item.application,
        action: item.action && {
          label: item.action.label,
          to: item.action.path,
          adminOnly: item.action.adminOnly,
        },
      });
    }
  }

  return groups;
}

/** Fetches the visible applications. Only runs once authenticated and a shell flag is on. */
export function useApplications() {
  return useQuery<ApplicationManifest[]>({
    queryKey: ["platform", "applications"],
    queryFn: () => api.get("/platform/applications"),
    enabled: (flags.registryNav || flags.platformShell) && isAuthenticated(),
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * Drops items owned by an app the caller can't open (see {@link AppNavItemMeta.application}),
 * then any group left empty. `available` is the caller's launchable apps.
 */
export function filterNavByApplications(
  groups: NavGroup[],
  available: ApplicationManifest[],
): NavGroup[] {
  const keys = new Set(available.map((a) => a.key));
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter((item) => !item.application || keys.has(item.application)),
    }))
    .filter((g) => g.items.length > 0);
}
