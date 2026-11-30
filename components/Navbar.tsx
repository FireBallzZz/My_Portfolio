"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import clsx from "clsx";
import { useActiveSection } from "@/lib/hooks";
import { profile } from "@/lib/data";
import { PAINTS } from "./paint/Motifs";

const links = [
  { id: "about", label: "About", color: PAINTS.pink },
  { id: "skills", label: "Skills", color: PAINTS.sky },
  { id: "projects", label: "Projects", color: PAINTS.yellow },
  { id: "timeline", label: "Timeline", color: PAINTS.green },
  { id: "contact", label: "Contact", color: PAINTS.orange },
];
const ids = links.map((l) => l.id);

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const active = useActiveSection(ids);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <header className={clsx("fixed inset-x-0 z-40 flex justify-center px-3 transition-[top] duration-300", scrolled ? "top-3" : "top-[78px]")}>
      <motion.nav
        initial={{ y: -30, opacity: 0, rotate: -1 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 160, damping: 16, delay: 0.2 }}
        className="plate flex w-full max-w-4xl items-center justify-between rounded-2xl bg-panel px-3 py-2"
      >
        <a
          href="#hero"
          onClick={go("hero")}
          className="plate flex h-10 items-center rounded-xl bg-red px-3"
          aria-label={`${profile.name}, back to top`}
        >
          <span className="sign sign-sm text-[18px] leading-none text-yellow">{profile.initials}</span>
        </a>

        <ul className="hidden items-center gap-1.5 md:flex">
          {links.map((link) => {
            const on = active === link.id;
            return (
              <li key={link.id} className="relative">
                {on && (
                  <motion.span
                    layoutId="nav-paint"
                    className="absolute inset-0 rounded-lg border-2 border-ink"
                    style={{ background: link.color }}
                    transition={{ type: "spring", stiffness: 420, damping: 30 }}
                  />
                )}
                <a
                  href={`#${link.id}`}
                  onClick={go(link.id)}
                  aria-current={on ? "true" : undefined}
                  className={clsx(
                    "relative flex h-10 items-center rounded-lg px-3.5 text-[15px] font-bold transition-colors duration-150",
                    on ? "text-ink" : "text-ink/70 hover:text-ink"
                  )}
                >
                  {link.label}
                </a>
              </li>
            );
          })}
        </ul>

        <a
          href={`mailto:${profile.email}`}
          data-cursor-text="hello"
          className="plate plate-press hidden h-10 items-center rounded-xl bg-teal px-4 text-[14px] font-extrabold text-panel md:inline-flex"
        >
          চলো কথা বলি
        </a>

        <button
          className="plate flex h-10 w-10 items-center justify-center rounded-xl bg-yellow text-ink md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X size={18} strokeWidth={2.5} /> : <Menu size={18} strokeWidth={2.5} />}
        </button>
      </motion.nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -12, rotate: -2 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ type: "spring", stiffness: 260, damping: 22 }}
            className="plate absolute inset-x-3 top-[64px] flex flex-col gap-2 rounded-2xl bg-panel p-3 md:hidden"
          >
            {links.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={go(link.id)}
                className="flex h-12 items-center rounded-xl border-2 border-ink px-4 text-[16px] font-extrabold text-ink"
                style={{ background: active === link.id ? link.color : "transparent" }}
              >
                {link.label}
              </a>
            ))}
            <a
              href={`mailto:${profile.email}`}
              className="plate mt-1 flex h-12 items-center justify-center rounded-xl bg-teal text-[16px] font-extrabold text-panel"
            >
              চলো কথা বলি · Let&rsquo;s talk
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
