"use client";

import { useState, useCallback, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import dynamic from "next/dynamic";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Skills from "@/components/Skills";
import Projects from "@/components/Projects";
import Timeline from "@/components/Timeline";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import { OPEN_GAME_EVENT } from "@/components/RickshawScroll";

// Lazy-load the game (and three.js with it) only when a visitor opts in.
const RickshawRun = dynamic(() => import("@/components/game/RickshawRun"), {
  ssr: false,
});

export default function Home() {
  const [rpgOpen, setRpgOpen] = useState(false);

  // Close on Esc — works for keyboard users, doesn't break mouse users.
  useEffect(() => {
    if (!rpgOpen) return;
    const onKey = (e: KeyboardEvent) => {
      // the game marks Esc as handled while driving (it opens its pause menu)
      if (e.key === "Escape" && !e.defaultPrevented) setRpgOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rpgOpen]);

  const openRpg = useCallback(() => setRpgOpen(true), []);
  const closeRpg = useCallback(() => setRpgOpen(false), []);

  // The little scroll rickshaw at the bottom of the screen opens the game.
  useEffect(() => {
    window.addEventListener(OPEN_GAME_EVENT, openRpg);
    return () => window.removeEventListener(OPEN_GAME_EVENT, openRpg);
  }, [openRpg]);

  return (
    <>
      <Navbar />
      <main id="main" className="relative">
        <Hero onEnterRpg={openRpg} />
        <About />
        <Skills />
        <Projects />
        <Timeline />
        <Contact />
      </main>
      <Footer />

      {/* RPG mode is opt-in and lives in its own layer. */}
      <AnimatePresence>
        {rpgOpen && (
          <motion.div
            key="rpg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="theme-night fixed inset-0 z-[120] bg-void"
            role="dialog"
            aria-modal="true"
            aria-label="Rickshaw Run — Forhad's World"
          >
            <RickshawRun onExit={closeRpg} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}