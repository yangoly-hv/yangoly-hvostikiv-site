"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/shared/utils/classnames";

type NavLink = { name: string; href: string };
type NavGroup = { name: string; items: NavLink[] };
type NavEntry = NavLink | NavGroup;

const isGroup = (entry: NavEntry): entry is NavGroup => "items" in entry;

// "/#about" and "/#contacts" are sections of the home page, never "the current page".
const isCurrent = (pathname: string, href: string) =>
  !href.includes("#") && href !== "/" && (pathname === href || pathname.startsWith(`${href}/`));

type DesktopNavProps = {
  light: boolean;
  hiddenHrefs: readonly string[];
};

const linkTone = (light: boolean, active: boolean) =>
  cn(
    "relative whitespace-nowrap py-2 text-[14px] font-semibold leading-none transition-colors duration-300 xl:text-[15px] 2xl:text-[16px]",
    "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:origin-left after:rounded-full after:transition-transform after:duration-300",
    light ? "text-white after:bg-white" : "text-dark after:bg-green",
    active ? "after:scale-x-100" : "after:scale-x-0 hover:after:scale-x-100 focus-visible:after:scale-x-100",
  );

const DesktopNav = ({ light, hiddenHrefs }: DesktopNavProps) => {
  const t = useTranslations("Header");
  const pathname = usePathname();
  const entries = (t.raw("desktopNav") as NavEntry[])
    .map((entry) =>
      isGroup(entry) ? { ...entry, items: entry.items.filter((item) => !hiddenHrefs.includes(item.href)) } : entry,
    )
    .filter((entry) => (isGroup(entry) ? entry.items.length > 0 : !hiddenHrefs.includes(entry.href)));

  return (
    <nav aria-label={t("mainNav")} className="hidden lg:block">
      <ul className="flex items-center gap-5 xl:gap-7 2xl:gap-9">
        {entries.map((entry) => (
          <li key={entry.name}>
            {isGroup(entry) ? (
              <NavDropdown group={entry} light={light} pathname={pathname} />
            ) : (
              <Link
                href={entry.href}
                className={linkTone(light, isCurrent(pathname, entry.href))}
                aria-current={isCurrent(pathname, entry.href) ? "page" : undefined}
              >
                {entry.name}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
};

type NavDropdownProps = { group: NavGroup; light: boolean; pathname: string };

const NavDropdown = ({ group, light, pathname }: NavDropdownProps) => {
  // Remember the page the panel was opened on: navigating away closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (value: boolean) => setOpenOn(value ? pathname : null);
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelId = useId();
  const active = group.items.some((item) => isCurrent(pathname, item.href));

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const closeSoon = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  };

  // Close on outside click and Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpenOn(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenOn(null);
      rootRef.current?.querySelector("button")?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => cancelClose, []);

  return (
    <div
      ref={rootRef}
      className="relative"
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse") return;
        cancelClose();
        setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") closeSoon();
      }}
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className={cn(linkTone(light, active), "flex items-center gap-1.5")}
      >
        {group.name}
        <svg
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
          aria-hidden
          className={cn("transition-transform duration-200", open && "rotate-180")}
        >
          <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {/* pt bridges the gap to the panel so the pointer never drops the hover on the way down. */}
      <div
        id={panelId}
        className={cn(
          "absolute left-1/2 top-full z-20 -translate-x-1/2 pt-4 transition-[opacity,translate] duration-200",
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
        )}
      >
        <ul className="min-w-[232px] rounded-[var(--radius-card)] bg-white p-2 shadow-[var(--shadow-card-hover)]">
          {group.items.map((item) => {
            const current = isCurrent(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "block whitespace-nowrap rounded-[10px] px-4 py-3 text-[15px] font-semibold leading-none transition-colors",
                    current ? "bg-orange-bg text-green" : "text-dark hover:bg-orange-bg hover:text-green",
                  )}
                >
                  {item.name}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};

export default DesktopNav;
