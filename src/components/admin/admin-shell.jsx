"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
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

function NavItems({ pathname, counts, collapsed, onNavigate }) {
  return (
    <nav className="flex-1 space-y-1 px-2 py-3" aria-label="Admin navigation">
      {ADMIN_NAV.map((item) => {
        const active =
          item.href === "/dashboard/admin"
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const badgeCount = item.badge ? counts?.[item.badge] || 0 : 0;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              active
                ? "bg-brand-orange-soft text-accent-soft-foreground"
                : "text-muted-foreground hover:bg-accent-soft/60 hover:text-foreground",
              collapsed && "justify-center px-2"
            )}
          >
            <Icon className={cn("size-4.5 shrink-0", active && "text-primary")} />
            {!collapsed ? (
              <>
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {badgeCount > 0 ? (
                  <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </span>
                ) : null}
              </>
            ) : badgeCount > 0 ? (
              <span className="absolute rounded-full bg-primary size-1.5 translate-x-3 -translate-y-2" />
            ) : null}
          </Link>
        );
      })}
      <div className="border-t pt-2">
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
      </div>
    </nav>
  );
}

function SidebarProfile({ user, collapsed, onLogout }) {
  return (
    <div className={cn("border-t p-3", collapsed && "px-2")}>
      <div className={cn("flex items-center gap-2.5", collapsed && "justify-center")}>
        <UserAvatar name={user?.name} src={user?.profileImage} className="size-9" />
        {!collapsed ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{user?.name || "Administrator"}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
          </div>
        ) : null}
      </div>
      {!collapsed ? (
        <div className="mt-3 flex items-center gap-2">
          <Badge variant="outline" className="flex-1 justify-center gap-1 text-[11px]">
            <ShieldCheck className="size-3" /> Administrator
          </Badge>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Log out"
            title="Log out"
            onClick={onLogout}
          >
            <LogOut className="size-4" />
          </Button>
        </div>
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
          "sticky top-0 z-60 bg-card flex h-16 items-center gap-2.5 border-b transition-colors hover:bg-accent-soft/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          isCollapsed ? "justify-center px-2" : "px-4"
        )}
      >
        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-orange text-brand-black font-bold">
          B
        </div>
        {!isCollapsed ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold tracking-tight">BECHEDAW.com</p>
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
    <div className="flex min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 border-r transition-[width] duration-200 lg:block",
          collapsed ? "w-19" : "w-64"
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarBody(collapsed)}</div>
      </aside>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-72 p-0 lg:hidden">
          <SheetHeader className="sr-only">
            <SheetTitle>Admin navigation</SheetTitle>
            <SheetDescription>Manage the Bechedaw marketplace</SheetDescription>
          </SheetHeader>
          {sidebarBody(false)}
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top navigation */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-card/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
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
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Link href="/" className="hover:text-foreground">Home</Link>
                <ChevronRight className="size-3" />
                <Link href="/dashboard/admin" className="hover:text-foreground">Admin</Link>
                <ChevronRight className="size-3" />
                <span className="truncate font-medium text-foreground">{current.label}</span>
              </nav>
              <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
                {current.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
              onClick={() => setTheme(isDark ? "light" : "dark")}
            >
              {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Notifications" className="relative">
                  <Bell className="size-4" />
                  {totalBadge > 0 ? (
                    <span className="absolute top-0 right-0 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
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
                <Button variant="ghost" size="icon-sm" aria-label="Admin account menu" className="rounded-full">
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
          {children}
        </main>
      </div>
    </div>
  );
}
