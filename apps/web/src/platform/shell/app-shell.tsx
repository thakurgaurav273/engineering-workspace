import { type ReactNode, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Target,
  FileText,
  ListTodo,
  Sparkles,
  Trophy,
  Settings,
  Search,
  Command,
  Sun,
  Moon,
  ChevronsUpDown,
  Menu,
  LogOut,
  Check,
  Loader2,
  LayoutGrid,
  SquareKanban,
  Network,
  Plus,
} from "lucide-react";
import { cn } from "@grovyn/utils";
import { getStoredAuth, clearAuth, getPushToken, clearPushToken } from "@/platform/auth/auth";
import { userInitials, avatarColor } from "@grovyn/utils";
import { useTheme } from "@/shared/lib/theme";
import { brand } from "@/shared/lib/brand";
import { BrandMark } from "@/shared/components/brand-mark";
import { notificationsApi } from "@/shared/lib/notifications";
import { useNotificationSocket, useForegroundPush } from "@/shared/hooks/use-notifications";
import { NotificationsBell } from "@/platform/shell/notifications-bell";
import { useOrganization } from "@/platform/auth/organization-context";
import { Popover, PopoverTrigger, PopoverContent } from "@grovyn/ui/components/popover";
import { CommandPalette } from "@/platform/shell/command-palette";
import { TenantSelector } from "@/platform/shell/admin-tenant";
import { Avatar } from "@grovyn/ui/primitives";
import { flags } from "@/shared/lib/flags";
import {
  useApplications,
  buildNavGroups,
  iconFor,
  filterNavByApplications,
  type NavGroup,
  type NavItem,
} from "@/platform/registry/app-registry";
import { useApplication } from "@/platform/registry/application-context";
import {
  APP_SIDEBAR_SECTIONS,
  type AppSidebarSection,
  type SidebarSearch,
} from "@/platform/registry/app-sidebar-sections";
import { PlanBadge } from "@/platform/plan/plan-locked";
import { InstallAppLink } from "@/platform/pwa/install-app";

// Static fallback navigation. Used when the registryNav flag is off, or as a safety net
// if the registry hasn't loaded yet - so the sidebar is never empty. The registry's
// Agile Workspace (key `engineering`) + core manifests are an exact mirror of this list.
const FALLBACK_NAV = [
  {
    // The app's own items carry no heading - the app switcher names the app.
    group: "",
    items: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { to: "/workspace", label: "My Work", icon: ListTodo },
      { to: "/checkins", label: "Check-ins", icon: ClipboardCheck },
      { to: "/issues", label: "Issues", icon: SquareKanban },
      { to: "/goals", label: "Goals", icon: Target },
      { to: "/reviews", label: "Reviews", icon: FileText },
      { to: "/recognition", label: "Recognition", icon: Sparkles },
      { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
    ],
  },
  {
    group: "Workspace",
    items: [
      {
        to: "/teams",
        label: "Teams",
        icon: Network,
        action: { label: "New team", to: "/teams?new=1", adminOnly: true },
      },
      {
        to: "/people",
        label: "People",
        icon: Users,
        action: { label: "Invite a member", to: "/people?invite=1", adminOnly: true },
      },
      { to: "/settings", label: "Settings", icon: Settings },
    ],
  },
];

/**
 * `right` is the side panel (xl and up). Below xl it renders inline: after the page content by
 * default, or before it with `rightFirst` (pages whose panel is the main action, like submitting
 * today's check-in).
 */
export function AppShell({
  children,
  right,
  rightFirst = false,
}: {
  children: ReactNode;
  right?: ReactNode;
  rightFirst?: boolean;
}) {
  const pathname = usePathname();
  const { isDark, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useRouter();

  const auth = getStoredAuth();
  const user = auth?.user;
  const displayName = user ? `${user.firstName} ${user.lastName}` : "-";
  const displayInitials = user ? userInitials(user.firstName, user.lastName) : "??";
  const displayEmail = user?.email ?? "";
  const avatarBg = user ? avatarColor(user.id) : "bg-indigo-500";

  const { currentOrganization, organizations, switchOrganization, isSwitching } = useOrganization();
  const [orgPopoverOpen, setOrgPopoverOpen] = useState(false);
  const [appSwitcherOpen, setAppSwitcherOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useNotificationSocket();
  useForegroundPush();

  // Navigation resolution, most-specific first:
  //  1. Platform shell on + inside an app -> only the active app's nav (+ platform nav).
  //     The shell knows no app by name; it renders the active manifest.
  //  2. Registry nav on -> all registered groups (pre-shell behaviour).
  //  3. Otherwise -> the static fallback, so the sidebar is never empty.
  const { data: registeredApps } = useApplications();
  const { applications, lockedApplications, activeApplication, platformNav, switchApplication } = useApplication();
  // Workspace items owned by an app the caller can't open (e.g. People) are dropped.
  const navGroups = filterNavByApplications(
    flags.platformShell && activeApplication
      ? buildNavGroups([activeApplication, ...platformNav], activeApplication)
      : flags.registryNav && registeredApps && registeredApps.length > 0
        ? buildNavGroups(registeredApps)
        : FALLBACK_NAV,
    applications,
  );
  // The active app may add a section below its own items (Agile Workspace: "Your teams").
  const section =
    flags.platformShell && activeApplication
      ? APP_SIDEBAR_SECTIONS[activeApplication.key]
      : undefined;
  const crumb =
    section?.crumb?.(pathname) ??
    mostSpecificItem(navGroups, pathname)?.label ??
    pageLabel(pathname);

  const handleLogout = () => {
    const pushToken = getPushToken();
    if (pushToken) {
      notificationsApi.unregisterDevice(pushToken).catch(() => {});
      clearPushToken();
    }
    clearAuth();
    navigate.push("/login");
  };

  const SidebarInner = (
    <div className="flex h-full flex-col w-full">
      <div className="flex h-14 items-center gap-2 px-5 border-b border-border">
        {/* Inside an org, its own identity (Settings -> Organization) replaces the platform's. */}
        <BrandMark
          name={currentOrganization?.name ?? brand.name}
          src={currentOrganization ? currentOrganization.logoUrl : brand.logoUrl}
          className="h-7 w-7 bg-muted"
        />
        <div className="flex flex-col leading-tight min-w-0">
          <span className="text-[13px] font-semibold tracking-tight truncate">
            {currentOrganization?.name ?? brand.name}
          </span>
          <span className="text-[10.5px] text-muted-foreground truncate">
            {currentOrganization ? brand.name : brand.tagline}
          </span>
        </div>
        {/* The switcher only exists when there's another organization to switch to. */}
        {organizations.length > 1 ? (
          <Popover open={orgPopoverOpen} onOpenChange={setOrgPopoverOpen}>
            <PopoverTrigger asChild>
              <button
                className="ml-auto grid h-6 w-6 shrink-0 place-items-center rounded-md hover:bg-accent text-muted-foreground disabled:opacity-50"
                disabled={isSwitching}
                aria-label="Switch organization"
              >
                <ChevronsUpDown className="h-3.5 w-3.5" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-64 p-1.5">
              <div className="px-2 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                Switch organization
              </div>
              <div className="space-y-0.5">
                {organizations.map((org) => {
                  const active = org.id === currentOrganization?.id;
                  return (
                    <button
                      key={org.id}
                      disabled={isSwitching}
                      onClick={async () => {
                        setOrgPopoverOpen(false);
                        if (!active) await switchOrganization(org.id).catch(() => {});
                      }}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] transition-colors disabled:opacity-50",
                        active
                          ? "bg-accent font-medium text-foreground"
                          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                      )}
                    >
                      <Avatar
                        initials={org.name.slice(0, 2).toUpperCase()}
                        color={avatarColor(org.id)}
                        size="xs"
                        src={org.logoUrl}
                      />
                      <span className="flex-1 truncate">{org.name}</span>
                      <span className="text-[10.5px] text-muted-foreground">{org.role}</span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
        ) : null}
      </div>
      <SidebarNav groups={navGroups} section={section} onNavigate={() => setMobileOpen(false)} />
      <div className="border-t border-border p-3 space-y-1">
        <div className="flex items-center gap-2.5 rounded-md p-1.5 hover:bg-accent/60 transition-colors">
          <Avatar initials={displayInitials} color={avatarBg} size="sm" src={user?.avatarUrl} />
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-medium truncate">{displayName}</div>
            <div className="text-[10.5px] text-muted-foreground truncate">{displayEmail}</div>
          </div>
        </div>
        <InstallAppLink className="flex w-full px-2 py-1.5 text-[12.5px] text-muted-foreground" />
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] text-muted-foreground hover:text-foreground hover:bg-accent/60 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-dvh overflow-hidden w-full bg-background text-foreground">
      {/* h-dvh, not h-screen: on phones 100vh includes the area behind the browser's toolbars. */}
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-[240px] shrink-0 border-r border-border bg-sidebar">
        {SidebarInner}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-foreground/30" onClick={() => setMobileOpen(false)} />
          <aside
            className="absolute inset-y-0 left-0 w-[min(280px,85vw)] bg-sidebar border-r border-border animate-slide-in-right"
            style={{ animation: "fade-in 0.2s ease-out" }}
          >
            {SidebarInner}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="relative z-30 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-background/80 backdrop-blur px-4 lg:px-6">
          <button
            className="lg:hidden -ml-1.5 grid h-9 w-9 place-items-center rounded-md hover:bg-accent"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="hidden md:flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <span>{brand.name}</span>
            <span className="text-border">/</span>
            <span className="text-foreground font-medium">{crumb}</span>
          </div>

          {/* Center: global search */}
          <div className="flex flex-1 justify-end px-1 md:justify-center md:px-2">
            <button
              onClick={() => setPaletteOpen(true)}
              className="grid h-9 w-9 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>
            <button
              onClick={() => setPaletteOpen(true)}
              className="hidden md:flex w-full max-w-md items-center gap-2 rounded-md border border-border bg-surface px-2.5 py-1.5 text-muted-foreground hover:bg-accent/60 transition-colors"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="flex-1 text-left text-[13px]">Search people, goals, check-ins…</span>
              <kbd className="hidden lg:flex items-center gap-0.5 rounded border border-border px-1.5 py-0.5 text-[10px] font-mono-num">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>
          </div>
          <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />

          {/* Right: app switcher + actions */}
          <div className="flex items-center gap-2">
            {/* Global tenant switcher - only in the Platform Administration center. Picking a
                tenant here rescopes every org-scoped admin page (users, roles, app-access, …). */}
            {pathname.startsWith("/admin") && <TenantSelector />}
            {flags.platformShell && applications.length + lockedApplications.length > 1 && (
              <Popover open={appSwitcherOpen} onOpenChange={setAppSwitcherOpen}>
                <PopoverTrigger asChild>
                  <button
                    className="flex items-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1.5 text-[12.5px] text-muted-foreground hover:bg-accent/60 hover:text-foreground transition-colors"
                    aria-label="Switch application"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline max-w-[120px] truncate">
                      {activeApplication?.name ?? "Apps"}
                    </span>
                    <ChevronsUpDown className="h-3 w-3 opacity-60" />
                  </button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-64 p-1.5">
                  <div className="px-2 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Switch application
                  </div>
                  <div className="space-y-0.5">
                    {applications.map((app) => {
                      const active = app.key === activeApplication?.key;
                      const Icon = iconFor(app.icon);
                      return (
                        <button
                          key={app.key}
                          onClick={() => {
                            setAppSwitcherOpen(false);
                            if (!active) switchApplication(app.key);
                          }}
                          className={cn(
                            "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] transition-colors",
                            active
                              ? "bg-accent font-medium text-foreground"
                              : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                          )}
                        >
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-accent">
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="flex-1 truncate">{app.name}</span>
                          {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                    {/* Apps the plan doesn't include: their route shows what an upgrade unlocks. */}
                    {lockedApplications.map((app) => {
                      const Icon = iconFor(app.icon);
                      return (
                        <Link
                          key={app.key}
                          href={app.routePrefix}
                          onClick={() => setAppSwitcherOpen(false)}
                          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
                        >
                          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-accent/60">
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <span className="flex-1 truncate">{app.name}</span>
                          {app.lockedByPlan && <PlanBadge plan={app.lockedByPlan.upgradeTo} />}
                        </Link>
                      );
                    })}
                  </div>
                  <div className="mt-1 border-t border-border pt-1">
                    <Link
                      href="/apps"
                      onClick={() => setAppSwitcherOpen(false)}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12.5px] text-muted-foreground hover:bg-accent/60 hover:text-foreground transition-colors"
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                      All applications
                    </Link>
                  </div>
                </PopoverContent>
              </Popover>
            )}
            <NotificationsBell />
            <button
              className="grid h-8 w-8 place-items-center rounded-md hover:bg-accent text-muted-foreground"
              onClick={() => setTheme(isDark ? "light" : "dark")}
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Avatar initials={displayInitials} color={avatarBg} size="sm" src={user?.avatarUrl} />
          </div>
        </header>

        <div className="flex min-w-0 flex-1 overflow-hidden">
          <main className="relative min-w-0 flex-1 overflow-y-auto">
            {/* Blocks the previous org's data from being seen while switchOrganization's
                query reset + refetch is in flight - lifted until that promise settles
                rather than dropped as soon as the request resolves. */}
            {isSwitching && (
              <div className="absolute inset-0 z-40 grid place-items-center bg-background/80 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Switching organization…
                </div>
              </div>
            )}
            {/* Below xl there's no separate sidebar column, so the right panel (e.g. the
                check-in/recognition submit forms) renders inline instead of disappearing. */}
            {right && rightFirst && <div className="xl:hidden">{right}</div>}
            {children}
            {right && !rightFirst && (
              <div className="border-t border-border xl:hidden">{right}</div>
            )}
          </main>
          {right && (
            <aside className="hidden xl:block w-[360px] shrink-0 border-l border-border bg-surface/40">
              {right}
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}

/** The nav item a URL belongs to: the longest matching path wins (/issues/x over /issues). */
function mostSpecificItem(groups: NavGroup[], pathname: string): NavItem | undefined {
  let best: NavItem | undefined;
  for (const item of groups.flatMap((g) => g.items)) {
    const hit = item.exact
      ? pathname === item.to
      : pathname === item.to || pathname.startsWith(item.to + "/");
    if (hit && (!best || item.to.length > best.to.length)) best = item;
  }
  return best;
}

interface SidebarNavProps {
  groups: NavGroup[];
  section?: AppSidebarSection;
  onNavigate: () => void;
}

/**
 * The sidebar's nav. Highlighting can depend on the query (a team-scoped page), and reading it
 * needs a Suspense boundary - so until it's readable the same list renders without it.
 */
function SidebarNav(props: SidebarNavProps) {
  return (
    <Suspense fallback={<SidebarNavList {...props} search={null} />}>
      <SidebarNavWithSearch {...props} />
    </Suspense>
  );
}

function SidebarNavWithSearch(props: SidebarNavProps) {
  const search = useSearchParams();
  return <SidebarNavList {...props} search={search} />;
}

function SidebarNavList({
  groups,
  section,
  onNavigate,
  search,
}: SidebarNavProps & { search: SidebarSearch | null }) {
  const pathname = usePathname();
  // A page the app's section owns (a team's Issues) doesn't also light up the app-wide item.
  const claimed = !!(section?.claims && search && section.claims(pathname, search));
  const activeTo = claimed ? undefined : mostSpecificItem(groups, pathname)?.to;
  const Section = section?.Section;
  const role = getStoredAuth()?.user?.role;
  const isOrgAdmin = role === "OWNER" || role === "ADMIN";

  return (
    <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
      {groups.map((g) => (
        <div key={g.group || "app"} className="space-y-6">
          <div>
            {g.group && (
              <div className="px-2 mb-1.5 text-[10.5px] font-medium uppercase tracking-wider text-muted-foreground">
                {g.group}
              </div>
            )}
            <ul className="space-y-0.5">
              {g.items.map((i) => {
                const active = i.to === activeTo;
                const Icon = i.icon;
                const action = i.action && (!i.action.adminOnly || isOrgAdmin) ? i.action : null;
                return (
                  <li key={i.to} className="group relative">
                    <Link
                      href={i.to}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-md px-2 py-1.5 text-[13px] transition-colors",
                        action && "pr-9",
                        active
                          ? "bg-accent text-foreground font-medium"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent/60",
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active ? "text-foreground" : "text-muted-foreground",
                        )}
                      />
                      <span className="truncate">{i.label}</span>
                    </Link>
                    {/* Quick create ("New team"): shown on hover/focus, always on touch screens. */}
                    {action && (
                      <Link
                        href={action.to}
                        onClick={onNavigate}
                        aria-label={action.label}
                        title={action.label}
                        className="absolute right-1 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          {/* The app's own section sits right below the app's items (the unlabelled group). */}
          {!g.group && Section && (
            <Section pathname={pathname} search={search} onNavigate={onNavigate} />
          )}
        </div>
      ))}
    </nav>
  );
}

function pageLabel(p: string) {
  if (p === "/") return "Dashboard";
  const seg = p.split("/").filter(Boolean)[0] ?? "";
  if (seg === "workspace") return "My Work";
  return seg.charAt(0).toUpperCase() + seg.slice(1);
}
