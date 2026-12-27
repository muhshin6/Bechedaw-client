"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { motion, MotionConfig } from "motion/react";
import { toast } from "sonner";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  ShieldCheck,
  ShoppingBag,
  Sun,
  UserCircle2,
} from "lucide-react";
import { ADMIN_NAV } from "@/lib/admin-nav.js";
import { getAdminNotifications } from "@/lib/admin.js";
import { useSession } from "@/components/auth/session-provider.jsx";
import { UserAvatar } from "@/components/admin/admin-shared.jsx";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.jsx";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet.jsx";
import { cn } from "@/lib/utils.js";

const STORAGE_KEY = "bechedaw:admin-sidebar-collapsed";

/* Sidebar entrance choreography: sections and links slide in one after another.
   MotionConfig(reducedMotion="user") strips the slide for visitors who prefer
   reduced motion and keeps a plain fade. */
const SIDEBAR_ITEM_DELAY_STEP = 0.045;
const SIDEBAR_BASE_DELAY = 0.08;

/** Group nav entries into labelled sections while preserving declared order. */
function groupNavSections(items) {
  const sections = [];
  for (const item of items) {
    const label = item.section || "Other";
    const last = sections[sections.length - 1];
    if (last && last.label === label) {
      last.items.push(item);
    } else {
      sections.push({ label, items: [item] });
    }
  }
  return sections;
}

const NAV_SECTIONS = groupNavSections(ADMIN_NAV);

const sectionOffsets = (() => {
  const offsets = [];
  let total = 0;
  for (const section of NAV_SECTIONS) {
    offsets.push(total);
    total += section.items.length;
  }
  offsets.total = total;
  return offsets;
})();

function NavItems({ pathname, counts, collapsed, onNavigate }) {
  let linkIndex = 0;
  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
      {NAV_SECTIONS.map((section, sectionIdx) => {
        const sectionDelay = SIDEBAR_BASE_DELAY + sectionOffsets[sectionIdx] * SIDEBAR_ITEM_DELAY_STEP;
        return (
        <motion.div
          key={section.label}
          initial={{ opacity: 0, x: -14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.32, delay: sectionDelay, ease: "easeOut" }}
        >
          {!collapsed ? (
            <p className="mb-1.5 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
              {section.label}
            </p>
          ) : (
            <div className="mx-3 mb-2 border-t border-border/60" />
          )}
          <div className="space-y-1">
            {section.items.map((item) => {
              const itemDelay = SIDEBAR_BASE_DELAY + linkIndex++ * SIDEBAR_ITEM_DELAY_STEP;
              const active =
                item.href === "/dashboard/admin"
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              const badgeCount = item.badge ? counts?.[item.badge] || 0 : 0;
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: itemDelay, ease: "easeOut" }}
                >
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      active
                        ? "bg-accent-soft font-semibold text-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-accent-soft/60 hover:text-foreground",
                      collapsed && "justify-center px-2"
                    )}
                  >
                    <Icon className={cn("size-4.5 shrink-0", active && "text-primary")} />
                    {!collapsed ? (
                      <>
                        <span className="min-w-0 flex-1 truncate">{item.label}</span>
                        {badgeCount > 0 ? (
                          <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-brand-orange px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            {badgeCount > 99 ? "99+" : badgeCount}
                          </span>
                        ) : null}
                      </>
                    ) : badgeCount > 0 ? (
                      <span className="absolute rounded-full bg-brand-orange size-1.5 translate-x-3 -translate-y-2" />
                    ) : null}
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
        );
      })}
      <motion.div
        className="border-t border-border/60 pt-2"
        initial={{ opacity: 0, x: -12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{
          duration: 0.3,
          delay: SIDEBAR_BASE_DELAY + (sectionOffsets.total || 0) * SIDEBAR_ITEM_DELAY_STEP + 0.06,
          ease: "easeOut",
        }}
      >
        <Link
          href="/"
          onClick={onNavigate}
          title={collapsed ? "Back to Home" : undefined}
          aria-label="Back to Home"
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors",
            "hover:bg-accent-soft/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
            collapsed && "justify-center px-2"
          )}
        >
          <Home className="size-4.5 shrink-0" />
          {!collapsed ? <span className="truncate">Back to Home</span> : null}
        </Link>
      </motion.div>
    </nav>
  );
}

function SidebarProfile({ user, collapsed, onLogout }) {
  return (
    <div className={cn("border-t border-border/70 p-3", collapsed && "px-2")}>
      <div
        className={cn(
          "flex items-center gap-2.5 rounded-xl bg-muted/60 p-2 transition-colors",
          collapsed && "justify-center"
        )}
      >
        <UserAvatar name={user?.name} src={user?.profileImage} className="size-9 shrink-0" />
        {!collapsed ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.name || "Administrator"}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
        ) : null}
        {!collapsed ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Log out"
            title="Log out"
            onClick={onLogout}
            className="shrink-0 text-muted-foreground hover:text-destructive"
          >
            <LogOut className="size-4" />
          </Button>
        ) : null}
      </div>
      {!collapsed ? (
        <Badge variant="outline" className="mt-2 w-full justify-center gap-1 text-[11px]">
          <ShieldCheck className="size-3" /> Administrator
        </Badge>
      ) : (
        <Button
          variant="ghost"
          size="icon-sm"
          className="mt-2 w-full"
          aria-label="Log out"
          title="Log out"
          onClick={onLogout}
        >
          <LogOut className="size-4" />
        </Button>
      )}
    </div>
  );
}

export function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useSession();
  const { resolvedTheme, setTheme } = useTheme();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState(null);

  useEffect(() => {
    try {
      setCollapsed(localStorage.getItem(STORAGE_KEY) === "true");
    } catch {
      // Storage may be unavailable in private browsing.
    }
  }, []);

  const toggleCollapsed = () => {
    setCollapsed((current) => {
      const next = !current;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const loadNotifications = useCallback(async () => {
    try {
      setNotifications(await getAdminNotifications());
    } catch {
      // Sidebar badges are non-blocking; rows below still show real errors.
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
    const interval = setInterval(() => void loadNotifications(), 60_000);
    return () => clearInterval(interval);
  }, [loadNotifications, pathname]);

  const handleLogout = async () => {
    await logout();
    toast.success("Signed out successfully.");
    router.replace("/login");
  };

  const current = ADMIN_NAV.find((item) =>
    item.href === "/dashboard/admin"
      ? pathname === item.href
      : pathname === item.href || pathname.startsWith(`${item.href}/`)
  ) || ADMIN_NAV[0];
  const totalBadge = notifications?.counts?.total || 0;
  const isDark = resolvedTheme === "dark";

  const sidebarBody = (isCollapsed) => (
    <div className="flex h-full flex-col bg-card">
      <Link
        href="/"
        title="Back to Home"
        aria-label="Bechedaw home"
        className={cn(
          "sticky top-0 z-60 flex h-16 shrink-0 items-center gap-2.5 border-b border-border/70 bg-card transition-colors hover:bg-accent-soft/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          isCollapsed ? "justify-center px-2" : "px-4"
        )}
      >
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-orange to-brand-orange-hover text-sm font-bold text-white shadow-sm shadow-brand-orange/30">
          <ShoppingBag className="size-4.5 shrink-0" />
        </div>
        {!isCollapsed ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold tracking-tight">BECHEDAW.com</p>
            <p className="text-[11px] text-muted-foreground">Admin Console</p>
          </div>
        ) : null}
      </Link>
      <NavItems
        pathname={pathname}
        counts={notifications?.counts}
        collapsed={isCollapsed}
        onNavigate={() => setMobileOpen(false)}
      />
      <SidebarProfile user={user} collapsed={isCollapsed} onLogout={handleLogout} />
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f6f6f7] dark:bg-[#17100c]">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-border/70 bg-card transition-[width] duration-200 lg:block",
          collapsed ? "w-19" : "w-64"
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarBody(collapsed)}</div>
      </aside>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 border-border/70 p-0 lg:hidden">
          <SheetHeader className="sr-only">
            <SheetTitle>Admin navigation</SheetTitle>
            <SheetDescription>Manage the Bechedaw marketplace</SheetDescription>
          </SheetHeader>
          {sidebarBody(false)}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top navigation */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border/70 bg-card/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-5" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden lg:inline-flex"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={toggleCollapsed}
            >
              {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl">
                {current.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
              title={isDark ? "Switch to light theme" : "Switch to dark theme"}
              className="size-9.5 rounded-xl border-border/70 bg-card shadow-xs hover:bg-accent-soft/60 hover:text-foreground"
              onClick={() => setTheme(isDark ? "light" : "dark")}
            >
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Notifications"
                  title="Notifications"
                  className="relative size-9.5 rounded-xl border-border/70 bg-card shadow-xs hover:bg-accent-soft/60 hover:text-foreground"
                >
                  <Bell className="size-4" />
                  {totalBadge > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 flex min-w-4 items-center justify-center rounded-full bg-brand-orange px-1 py-px text-[9px] font-bold text-white shadow-xs">
                      {totalBadge > 9 ? "9+" : totalBadge}
                    </span>
                  ) : null}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel className="flex items-center justify-between">
                  <span>Notifications</span>
                  <Badge variant="secondary">{totalBadge} pending</Badge>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications?.items?.length ? (
                  notifications.items.map((item) => (
                    <DropdownMenuItem key={item.id} asChild>
                      <Link href={item.href} className="flex flex-col items-start gap-0.5 py-2">
                        <span className="text-sm font-medium">{item.title}</span>
                        {item.detail ? (
                          <span className="text-xs text-muted-foreground">{item.detail}</span>
                        ) : null}
                      </Link>
                    </DropdownMenuItem>
                  ))
                ) : (
                  <p className="px-2 py-4 text-center text-sm text-muted-foreground">
                    Everything is up to date.
                  </p>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void loadNotifications()}>
                  Refresh notifications
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Admin account menu"
                  title="Account menu"
                  className="size-9.5 rounded-xl border-border/70 bg-card shadow-xs hover:bg-accent-soft/60 hover:text-foreground"
                >
                  <UserAvatar name={user?.name} src={user?.profileImage} className="size-7" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <p className="truncate text-sm font-semibold">{user?.name || "Administrator"}</p>
                  <p className="truncate text-xs font-normal text-muted-foreground">{user?.email}</p>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/user/profile">
                    <UserCircle2 className="size-4" /> Account profile
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/admin">
                    <LayoutDashboard className="size-4" /> Admin overview
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/">
                    <Home className="size-4" /> Back to Home
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
                  <LogOut className="size-4" /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <MotionConfig reducedMotion="user">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, ease: "easeOut" }}
            >
              {children}
            </motion.div>
          </MotionConfig>
        </main>
      </div>
    </div>
  );
}
