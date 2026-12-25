"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Package,
  Settings,
  ShoppingBag,
  Store,
} from "lucide-react";
import { useSession } from "@/components/auth/session-provider.jsx";
import { NavbarSearch } from "@/components/layout/navbar-search.jsx";
import ParticleTether from "@/components/originkit/particle-tether.jsx";
import {
  dashboardPathForRole,
  roleCanAccessDashboard,
} from "@/lib/dashboard-routing.js";
import { cn } from "@/lib/utils.js";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar.jsx";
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
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet.jsx";
import { BurgerCheckbox } from "@/components/ui/burger-checkbox.jsx";
import { ThemeToggle } from "@/components/ui/theme-toggle.jsx";

const publicLinks = [
  { label: "Home", href: "/" },
  { label: "Browse Listings", href: "/listings" },
  { label: "Categories", href: "/#categories" },
  { label: "About Us", href: "/#about" },
  { label: "Contact", href: "/contact" },
];

const dashboardHref = (role) => dashboardPathForRole(role) || "/dashboard";

const isPathActive = (pathname, href) => {
  const path = href.split("#")[0] || "/";
  if (path === "/") return pathname === "/";
  return pathname === path || pathname.startsWith(`${path}/`);
};

const isLinkActive = (link, pathname, hash) => {
  const [linkPath, linkHash] = link.href.split("#");
  const normalizedPath = linkPath || "/";
  if (!isPathActive(pathname, normalizedPath)) return false;
  if (linkHash) return hash === `#${linkHash}`;
  // On the home page, section links (#categories, #about) take precedence over Home.
  return normalizedPath !== "/" || !hash;
};

export function Navbar() {
  const { user, status, logout } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const [hash, setHash] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const authenticated = status === "authenticated";

  useEffect(() => {
    const syncHash = () => setHash(window.location.hash);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    window.addEventListener("popstate", syncHash);
    return () => {
      window.removeEventListener("hashchange", syncHash);
      window.removeEventListener("popstate", syncHash);
    };
  }, [pathname]);

  const handleLinkClick = (href) => {
    setHash(href.includes("#") ? `#${href.split("#")[1]}` : "");
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  const initials = user?.name?.charAt(0).toUpperCase() || "U";

  // The admin console provides its own sidebar and topbar.
  if (pathname === "/dashboard/admin" || pathname.startsWith("/dashboard/admin/")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-60 border-b bg-background/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-1 text-xl font-bold tracking-tight">
          <ShoppingBag className="size-7 stroke-[2.25] text-brand-orange" />
          <p className="text-[#2b1c17] hover:text-brand-orange dark:text-brand-cream/94 dark:hover:text-brand-orange">BECHEDAW.com</p>
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {publicLinks.map((link) => {
            const active = isLinkActive(link, pathname, hash);
            return (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => handleLinkClick(link.href)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative lg:text-lg font-semibold transition-colors hover:text-brand-orange",
                  active &&
                    "text-brand-orange after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:rounded-full after:bg-brand-orange"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <NavbarSearch enableShortcut />
          <ThemeToggle />
          {status === "loading" ? (
            <span role="status" aria-label="Loading" className="inline-flex">
              <ParticleTether width={28} height={28} dotColor="#ff6a2b" />
            </span>
          ) : authenticated ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className={cn(
                    "gap-2",
                    pathname.startsWith("/dashboard") &&
                      "bg-accent-soft text-accent-soft-foreground"
                  )}
                >
                  <Avatar size="sm">
                    {user.profileImage ? (
                      <AvatarImage src={user.profileImage} alt="" />
                    ) : null}
                    <AvatarFallback>{initials}</AvatarFallback>
                  </Avatar>
                  <span className="max-w-24 truncate">{user.name}</span>
                  <ChevronDown className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 mt-2.5">
                <DropdownMenuLabel className="flex items-center gap-2">
                  My account
                  <Badge variant="secondary" className="capitalize">
                    {user.role}
                  </Badge>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={dashboardHref(user.role)}>
                    <LayoutDashboard /> Dashboard
                  </Link>
                </DropdownMenuItem>
                {roleCanAccessDashboard(user.role, "seller") && (
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/seller">
                      <Store /> My Listings
                    </Link>
                  </DropdownMenuItem>
                )}
                {roleCanAccessDashboard(user.role, "buyer") && (
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/buyer">
                      <ShoppingBag /> My Orders
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link href="/dashboard/user/profile">
                    <Settings /> Profile Settings
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={handleLogout}>
                  <LogOut /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button
                variant="outline"
                asChild
                className={cn(
                  isPathActive(pathname, "/login") &&
                    "border-brand-orange text-brand-orange"
                )}
              >
                <Link
                  href="/login"
                  aria-current={isPathActive(pathname, "/login") ? "page" : undefined}
                >
                  Login
                </Link>
              </Button>
              <Button
                asChild
                className={cn(
                  isPathActive(pathname, "/register") &&
                    "ring-2 ring-brand-orange/50 ring-offset-2 ring-offset-background"
                )}
              >
                <Link
                  href="/register"
                  aria-current={isPathActive(pathname, "/register") ? "page" : undefined}
                >
                  Register
                </Link>
              </Button>
            </>
          )}
        </div>

        <Sheet
          modal={false}
          open={mobileMenuOpen}
          onOpenChange={setMobileMenuOpen}
        >
          <BurgerCheckbox
            checked={mobileMenuOpen}
            onCheckedChange={setMobileMenuOpen}
            className="md:hidden"
          />
          <SheetContent
            side="right"
            showCloseButton={false}
            overlayClassName="top-16 z-40"
            className="top-16 right-0 bottom-0 z-40 h-[calc(100dvh-4rem)] w-72 border-l"
            onPointerDownOutside={(event) => {
              if (event.target?.closest?.("[data-burger-toggle]")) event.preventDefault();
            }}
            onInteractOutside={(event) => {
              if (event.target?.closest?.("[data-burger-toggle]")) event.preventDefault();
            }}
          >
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2 text-xl">
                <ShoppingBag className="size-7 stroke-[2.25]" /> BECHEDAW.com
              </SheetTitle>
              <SheetDescription>
                Buy and sell in your community.
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-1 px-4">
              <div className="flex items-center justify-between px-3 py-2">
                <span className="text-sm font-semibold">Dark mode</span>
                <div className="flex items-center gap-1">
                  <NavbarSearch onBeforeOpen={() => setMobileMenuOpen(false)} />
                  <ThemeToggle />
                </div>
              </div>

              {publicLinks.map((link) => {
                const active = isLinkActive(link, pathname, hash);
                return (
                  <SheetClose asChild key={link.label}>
                    <Link
                      href={link.href}
                      onClick={() => handleLinkClick(link.href)}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent-soft",
                        active && "bg-accent-soft font-semibold text-accent-soft-foreground"
                      )}
                    >
                      {link.label}
                    </Link>
                  </SheetClose>
                );
              })}

              <div className="my-2 border-t" />

              {authenticated ? (
                <>
                  <SheetClose asChild>
                    <Link
                      href={dashboardHref(user.role)}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={
                        isPathActive(pathname, dashboardHref(user.role))
                          ? "page"
                          : undefined
                      }
                      className={cn(
                        "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent-soft",
                        isPathActive(pathname, dashboardHref(user.role)) &&
                          "bg-accent-soft font-semibold text-accent-soft-foreground"
                      )}
                    >
                      <LayoutDashboard className="size-4" /> Dashboard
                    </Link>
                  </SheetClose>
                  {roleCanAccessDashboard(user.role, "seller") && (
                    <SheetClose asChild>
                      <Link
                        href="/dashboard/seller"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={
                          isPathActive(pathname, "/dashboard/seller") ? "page" : undefined
                        }
                        className={cn(
                          "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent-soft",
                          isPathActive(pathname, "/dashboard/seller") &&
                            "bg-accent-soft font-semibold text-accent-soft-foreground"
                        )}
                      >
                        <Package className="size-4" /> My Listings
                      </Link>
                    </SheetClose>
                  )}
                  {roleCanAccessDashboard(user.role, "buyer") && (
                    <SheetClose asChild>
                      <Link
                        href="/dashboard/buyer"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-current={
                          isPathActive(pathname, "/dashboard/buyer") ? "page" : undefined
                        }
                        className={cn(
                          "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent-soft",
                          isPathActive(pathname, "/dashboard/buyer") &&
                            "bg-accent-soft font-semibold text-accent-soft-foreground"
                        )}
                      >
                        <ShoppingBag className="size-4" /> My Orders
                      </Link>
                    </SheetClose>
                  )}
                  <SheetClose asChild>
                    <Link
                      href="/dashboard/user/profile"
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={
                        isPathActive(pathname, "/dashboard/user/profile")
                          ? "page"
                          : undefined
                      }
                      className={cn(
                        "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-accent-soft",
                        isPathActive(pathname, "/dashboard/user/profile") &&
                          "bg-accent-soft font-semibold text-accent-soft-foreground"
                      )}
                    >
                      <Settings className="size-4" /> Profile Settings
                    </Link>
                  </SheetClose>
                  <SheetClose asChild>
                    <Button
                      variant="outline"
                      className="mt-2 justify-start"
                      onClick={handleLogout}
                    >
                      <LogOut /> Logout
                    </Button>
                  </SheetClose>
                </>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <SheetClose asChild>
                    <Button
                      variant="outline"
                      asChild
                      className={cn(
                        isPathActive(pathname, "/login") &&
                          "border-brand-orange text-brand-orange"
                      )}
                    >
                      <Link
                        href="/login"
                        aria-current={
                          isPathActive(pathname, "/login") ? "page" : undefined
                        }
                      >
                        Login
                      </Link>
                    </Button>
                  </SheetClose>
                  <SheetClose asChild>
                    <Button
                      asChild
                      className={cn(
                        isPathActive(pathname, "/register") &&
                          "ring-2 ring-brand-orange/50 ring-offset-2 ring-offset-background"
                      )}
                    >
                      <Link
                        href="/register"
                        aria-current={
                          isPathActive(pathname, "/register") ? "page" : undefined
                        }
                      >
                        Register
                      </Link>
                    </Button>
                  </SheetClose>
                </div>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </header>
  );
}
