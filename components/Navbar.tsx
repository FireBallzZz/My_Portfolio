"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import clsx from "clsx";
import { useActiveSection } from "@/lib/hooks";
import { profile } from "@/lib/data";
import Button from "./Button";

const links = [
  { id: "about", label: "About" },
  { id: "skills", label: "Skills" },
  { id: "projects", label: "Projects" },
  { id: "timeline", label: "Timeline" },
  { id: "contact", label: "Contact" },
];
const ids = links.map((l) => l.id);

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const active = useActiveSection(ids);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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
    <header
      className={clsx(
        "fixed inset-x-0 top-0 z-40 border-b transition-colors duration-200",
        scrolled || open
          ? "border-white/[0.07] bg-void/85 backdrop-blur-md"
          : "border-transparent"
      )}
    >
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-10 lg:px-0">
        <a
          href="#hero"
          onClick={go("hero")}
          className="font-display text-[16px] font-medium text-ink"
          aria-label={`${profile.name}, back to top`}
        >
          {profile.name.split(" ")[0]}
          <span className="text-cyan">.</span>
        </a>

        <ul className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <li key={link.id}>
              <a
                href={`#${link.id}`}
                onClick={go(link.id)}
                aria-current={active === link.id ? "true" : undefined}
                className={clsx(
                  "flex h-9 items-center rounded-lg px-3 text-[14px] transition-colors duration-150",
                  active === link.id ? "text-ink" : "text-muted hover:text-ink"
                )}
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="hidden md:block">
          <Button variant="secondary" size="sm" href={`mailto:${profile.email}`}>
            Email me
          </Button>
        </div>

        <button
          className="flex h-9 w-9 items-center justify-center rounded-lg text-ink md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X size={18} strokeWidth={1.5} /> : <Menu size={18} strokeWidth={1.5} />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-1 border-t border-white/[0.07] px-5 pb-5 pt-3 md:hidden"
          >
            {links.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={go(link.id)}
                className={clsx(
                  "flex h-11 items-center rounded-lg px-3 text-[15px]",
                  active === link.id ? "bg-white/[0.05] text-ink" : "text-muted"
                )}
              >
                {link.label}
              </a>
            ))}
            <Button href={`mailto:${profile.email}`} className="mt-3">
              Email me
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
