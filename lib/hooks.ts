"use client";

import { useEffect, useState } from "react";

/** True on touch/coarse-pointer devices — used to skip cursor-follow and
 *  tilt effects that don't make sense without a mouse. */
export function useIsTouchDevice() {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const initial = setTimeout(() => setIsTouch(mq.matches), 0);
    const handler = (e: MediaQueryListEvent) => setIsTouch(e.matches);
    mq.addEventListener("change", handler);
    return () => {
      clearTimeout(initial);
      mq.removeEventListener("change", handler);
    };
  }, []);

  return isTouch;
}

/** Which section the reader is looking at, for nav highlighting. Nothing is
 *  highlighted above the first section; the last section wins at the very
 *  bottom even when it is too short to reach the middle of the screen. */
export function useActiveSection(ids: string[]) {
  const [active, setActive] = useState("");

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) {
        setActive(ids[ids.length - 1] ?? "");
        return;
      }
      const line = window.innerHeight * 0.45;
      let current = "";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ids]);

  return active;
}
