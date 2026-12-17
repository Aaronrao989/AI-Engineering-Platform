"use client";

/**
 * Top bar: logo, centred navigation with a pointer that slides to the section
 * being scrolled or hovered, and the account menu on the right.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { ChevronDown, History, LogOut, ShieldCheck, Workflow } from "lucide-react";
import { Brand } from "./Brand";

const DASHBOARD = "/platform/dashboard";
const SECTIONS = ["pipeline", "results", "tools"];
const TABS = [
  { id: "pipeline", label: "Pipeline", href: `${DASHBOARD}#pipeline` },
  { id: "results", label: "Results", href: `${DASHBOARD}#results` },
  { id: "tools", label: "Tools", href: `${DASHBOARD}#tools` },
  { id: "explorer", label: "Run Explorer", href: "/platform/reliability" },
];
const TOOL_PAGES = ["analyze", "generate", "debug", "document"].map((t) => `/platform/${t}`);

export function TopBar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const onDashboard = pathname === DASHBOARD;

  const [section, setSection] = useState(SECTIONS[0]);
  const [hovered, setHovered] = useState<string | null>(null);
  const [pointer, setPointer] = useState({ left: 0, width: 0 });
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const account = useRef<HTMLDivElement>(null);

  const active = onDashboard
    ? section
    : pathname === "/platform/reliability"
      ? "explorer"
      : TOOL_PAGES.includes(pathname)
        ? "tools"
        : null;
  const target = hovered ?? active;

  // Follow the scroll: the active section is the last one above the upper third.
  useEffect(() => {
    if (!onDashboard) return;
    const main = document.querySelector<HTMLElement>(".platform-main");
    if (!main) return;
    const update = () => {
      const line = main.getBoundingClientRect().top + main.clientHeight * 0.35;
      let current = SECTIONS[0];
      for (const id of SECTIONS) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top < line) current = id;
      }
      if (main.scrollTop > 0 && main.scrollTop + main.clientHeight >= main.scrollHeight - 4) {
        current = SECTIONS[SECTIONS.length - 1];
      }
      setSection(current);
    };
    update();
    main.addEventListener("scroll", update, { passive: true });
    return () => main.removeEventListener("scroll", update);
  }, [onDashboard]);

  useLayoutEffect(() => {
    const measure = () => {
      const el = target && nav.current?.querySelector<HTMLElement>(`[data-tab="${target}"]`);
      setPointer(el ? { left: el.offsetLeft, width: el.offsetWidth } : { left: 0, width: 0 });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav.current!);
    return () => observer.disconnect();
  }, [target]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !account.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const name = session?.user?.name || session?.user?.email?.split("@")[0] || "Account";

  return (
    <header className="topbar">
      <Link href={DASHBOARD} className="topbar-logo"><Brand /></Link>

      <nav ref={nav} className="topnav" aria-label="Main" onPointerLeave={() => setHovered(null)}>
        <i className="topnav-pointer" style={{ ...pointer, opacity: pointer.width ? 1 : 0 }} aria-hidden />
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.href}
            data-tab={t.id}
            data-lit={t.id === target}
            aria-current={t.id === active ? "true" : undefined}
            onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(t.id)}
            onClick={(e) => {
              setHovered(null);
              const el = onDashboard && document.getElementById(t.id);
              if (!el) return;
              e.preventDefault();
              el.scrollIntoView({ behavior: "smooth" });
            }}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div ref={account} className="account">
        <button className="account-button" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="account-avatar">{name[0].toUpperCase()}</span>
          <span className="account-name">{name}</span>
          <ChevronDown size={16} />
        </button>
        {open && (
          <div className="account-menu">
            <div className="account-who">
              <strong>{name}</strong>
              <span>{session?.user?.email}</span>
            </div>
            <Link href="/platform/history" onClick={() => setOpen(false)}>
              <History size={18} /> History
            </Link>
            <Link href="/platform/reliability" onClick={() => setOpen(false)}>
              <ShieldCheck size={18} /> Run Explorer
            </Link>
            <Link href="/#workflow" onClick={() => setOpen(false)}>
              <Workflow size={18} /> How the pipeline works
            </Link>
            <button onClick={() => signOut({ callbackUrl: "/login" })}>
              <LogOut size={18} /> Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
