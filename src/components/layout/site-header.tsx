"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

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

export function SiteHeader() {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user;
  const dashboardHref = user?.role === "admin"
    ? "/dashboard/admin"
    : user?.role === "seller"
      ? user.sellerStatus === "approved" ? "/dashboard/seller" : "/dashboard/seller/status"
      : "/dashboard/user";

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
        <div className="nav-actions">
          {isPending ? null : user ? (
            <>
              <Link className="nav-login" href={dashboardHref}>My account</Link>
              <button className="nav-register" onClick={handleSignOut} type="button">Sign out</button>
            </>
          ) : (
            <>
              <Link className="nav-login" href="/login">Log in</Link>
              <Link className="nav-register" href="/register">Join the community</Link>
            </>
          )}
          {logoutError ? <p aria-live="polite" className="nav-logout-error">{logoutError}</p> : null}
        </div>
        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="menu-toggle"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
      <nav aria-label="Mobile navigation" className="mobile-nav" data-open={menuOpen}>
        <Link href="/" onClick={() => setMenuOpen(false)}>Home</Link>
        {navigation.map((item) => (
          <Link href={item.href} key={item.href} onClick={() => setMenuOpen(false)}>{item.label}</Link>
        ))}
        <div className="mobile-account-links">
          {user ? (
            <>
              <Link href={dashboardHref} onClick={() => setMenuOpen(false)}>My account</Link>
              <button className="nav-login" onClick={handleSignOut} type="button">Sign out</button>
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
