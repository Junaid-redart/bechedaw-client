"use client";

import Link from "next/link";
import Image from "next/image";
import { ChevronDown, Menu, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { getHeaderAccountRoutes } from "@/lib/site-navigation";

const navigation = [
  { label: "Browse listings", href: "/browse" },
  { label: "Categories", href: "/categories" },
  { label: "About us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

function Brand() {
  return (
    <Link aria-label="Bechedaw home" className="brand" href="/">
      <span aria-hidden="true" className="brand-mark">b.</span>
      <span className="brand-name">bechedaw<span>.</span></span>
    </Link>
  );
}

function SearchForm({ mobile = false }: { mobile?: boolean }) {
  return (
    <form action="/browse" className={mobile ? "header-search header-search-mobile" : "header-search"} role="search">
      <label className="sr-only" htmlFor={mobile ? "mobile-site-search" : "site-search"}>Search listings</label>
      <Search aria-hidden="true" size={16} />
      <input id={mobile ? "mobile-site-search" : "site-search"} maxLength={120} name="q" placeholder="Search listings" type="search" />
      <button aria-label="Search listings" type="submit">Search</button>
    </form>
  );
}

export function SiteHeader() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const { dashboardHref, approvedSeller, ordersHref, profileHref } = getHeaderAccountRoutes(user);

  async function handleSignOut() {
    setLogoutError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setLogoutError(result.error.message || "Sign out could not be completed. Please try again.");
        return;
      }
      setMenuOpen(false);
      router.replace("/");
      router.refresh();
    } catch {
      setLogoutError("Sign out could not be completed. Please try again.");
    }
  }

  return (
    <header className="site-header">
      <div className="top-note">Good things deserve another story <span>✳</span> Find yours in the community</div>
      <div className="nav-shell">
        <Brand />
        <nav aria-label="Main navigation" className="desktop-nav">
          <Link href="/">Home</Link>
          {navigation.map((item) => <Link href={item.href} key={item.href}>{item.label}</Link>)}
        </nav>
        <SearchForm />
        <div className="nav-actions">
          {isPending ? null : user ? (
            <details className="nav-account">
              <summary aria-label={`Open account menu for ${user.name}`}>
                <span className="nav-avatar">
                  {user.image
                    ? <Image alt="" height={34} src={user.image} unoptimized width={34} />
                    : <span aria-hidden="true">{user.name.trim().slice(0, 1).toUpperCase()}</span>}
                </span>
                <span className="nav-account-name">{user.name}</span>
                <ChevronDown aria-hidden="true" size={15} />
              </summary>
              <div className="nav-account-menu">
                <Link href={dashboardHref}>Dashboard</Link>
                {approvedSeller ? <Link href="/dashboard/seller/listings">My Listings</Link> : null}
                {user.role !== "admin" ? <Link href={ordersHref}>My Orders</Link> : null}
                {user.role !== "admin" ? <Link href={profileHref}>Profile Settings</Link> : null}
                <button onClick={handleSignOut} type="button">Log out</button>
              </div>
            </details>
          ) : (
            <>
              <Link className="nav-login" href="/login">Log in</Link>
              <Link className="nav-register" href="/register">Join the community</Link>
            </>
          )}
          {logoutError ? <p aria-live="polite" className="nav-logout-error">{logoutError}</p> : null}
        </div>
        <button
          aria-controls="site-mobile-navigation"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="menu-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          ref={menuToggleRef}
          type="button"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <nav
        aria-label="Mobile navigation"
        className="mobile-nav"
        data-open={menuOpen}
        id="site-mobile-navigation"
        onKeyDown={(event) => {
          if (event.key === "Escape" && menuOpen) {
            setMenuOpen(false);
            menuToggleRef.current?.focus();
          }
        }}
      >
        <SearchForm mobile />
        <Link href="/" onClick={() => setMenuOpen(false)}>Home</Link>
        {navigation.map((item) => (
          <Link href={item.href} key={item.href} onClick={() => setMenuOpen(false)}>{item.label}</Link>
        ))}
        <div className="mobile-account-links">
          {user ? (
            <>
              <Link href={dashboardHref} onClick={() => setMenuOpen(false)}>Dashboard</Link>
              {approvedSeller ? <Link href="/dashboard/seller/listings" onClick={() => setMenuOpen(false)}>My Listings</Link> : null}
              {user.role !== "admin" ? <Link href={ordersHref} onClick={() => setMenuOpen(false)}>My Orders</Link> : null}
              {user.role !== "admin" ? <Link href={profileHref} onClick={() => setMenuOpen(false)}>Profile Settings</Link> : null}
              <button className="nav-login" onClick={handleSignOut} type="button">Log out</button>
            </>
          ) : isPending ? null : (
            <>
              <Link href="/login" onClick={() => setMenuOpen(false)}>Log in</Link>
              <Link href="/register" onClick={() => setMenuOpen(false)}>Join the community</Link>
            </>
          )}
        </div>
        {logoutError ? <p aria-live="polite" className="auth-message auth-message-error">{logoutError}</p> : null}
      </nav>
    </header>
  );
}
