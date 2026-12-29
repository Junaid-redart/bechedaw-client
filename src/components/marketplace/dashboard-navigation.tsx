"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { getActiveDashboardHref, getDashboardNavigation } from "@/lib/dashboard-navigation-model";

type DashboardNavigationProps = {
  role: string;
  sellerStatus?: string;
};

export function DashboardNavigation({ role, sellerStatus }: DashboardNavigationProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const links = getDashboardNavigation(role, sellerStatus);
  const activeHref = getActiveDashboardHref(pathname, links);

  function handleNavigationKeyDown(event: React.KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && isOpen) {
      setIsOpen(false);
      toggleRef.current?.focus();
    }
  }

  return (
    <aside aria-label="Dashboard sidebar" className="dashboard-sidebar" onKeyDown={handleNavigationKeyDown}>
      <div className="dashboard-sidebar-heading">
        <p className="dashboard-sidebar-label">Workspace</p>
        <button
          aria-controls="dashboard-navigation-links"
          aria-expanded={isOpen}
          className="dashboard-sidebar-toggle"
          onClick={() => setIsOpen((current) => !current)}
          ref={toggleRef}
          type="button"
        >
          {isOpen ? "Close menu" : "Open menu"}
        </button>
      </div>
      <nav
        aria-label="Dashboard navigation"
        className="dashboard-sidebar-links"
        data-open={isOpen}
        id="dashboard-navigation-links"
      >
        {links.map(({ label, href }) => (
          <Link
            aria-current={activeHref === href ? "page" : undefined}
            className={activeHref === href ? "dashboard-nav-link dashboard-nav-link-active" : "dashboard-nav-link"}
            href={href}
            key={href}
            onClick={() => setIsOpen(false)}
          >
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
