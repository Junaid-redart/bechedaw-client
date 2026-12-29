import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8").replace(/\s+/g, " ");
const header = readFileSync(join(process.cwd(), "src/components/layout/site-header.tsx"), "utf8");

function mediaBlock(start: string, end?: string, from = 0): string {
  const startAt = css.indexOf(start, from);
  const endAt = end ? css.indexOf(end, startAt + start.length) : css.length;
  assert.notEqual(startAt, -1, `Expected responsive rule ${start}`);
  if (end) assert.notEqual(endAt, -1, `Expected responsive rule after ${start}`);
  return css.slice(startAt, endAt);
}

test("375px public header keeps the menu toggle in the visible flex row", () => {
  const tablet = mediaBlock("@media (max-width: 850px)", "@media (max-width: 540px)");
  const phone = mediaBlock("@media (max-width: 540px)", "@media (prefers-reduced-motion: reduce)");

  assert.match(tablet, /\.menu-toggle\s*\{[^}]*display:\s*grid/);
  assert.match(tablet, /\.mobile-nav\[data-open="true"\]\s*\{[^}]*display:\s*grid/);
  assert.match(phone, /\.nav-shell\s*\{[^}]*width:\s*calc\(100%\s*-\s*32px\)/);
  assert.match(phone, /\.menu-toggle\s*\{[^}]*position:\s*static/);
  assert.match(phone, /\.menu-toggle\s*\{[^}]*margin-left:\s*auto/);
  assert.doesNotMatch(phone, /\.menu-toggle\s*\{[^}]*position:\s*absolute/);
});

test("public mobile menu exposes its state and supports Escape to close", () => {
  assert.match(header, /aria-controls="site-mobile-navigation"/);
  assert.match(header, /aria-expanded=\{menuOpen\}/);
  assert.match(header, /event\.key === "Escape" && menuOpen/);
  assert.match(header, /menuToggleRef\.current\?\.focus\(\)/);
});

test("dashboard layout collapses to one column and uses a compact phone width", () => {
  const dashboardTabletStart = css.lastIndexOf("@media (max-width: 850px)");
  const dashboardPhoneStart = css.lastIndexOf("@media (max-width: 600px)");
  const tablet = mediaBlock("@media (max-width: 850px)", "@media (max-width: 600px)", dashboardTabletStart);
  const phone = mediaBlock("@media (max-width: 600px)", undefined, dashboardPhoneStart);

  assert.match(tablet, /\.dashboard-shell\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  assert.match(tablet, /\.dashboard-sidebar-toggle\s*\{[^}]*display:\s*inline-flex/);
  assert.match(phone, /\.dashboard-shell\s*\{[^}]*width:\s*calc\(100%\s*-\s*32px\)/);
  assert.match(phone, /\.dashboard-shell-main\s*>\s*\.page-shell\.container-shell\s*\{[^}]*padding-block:/);
});
