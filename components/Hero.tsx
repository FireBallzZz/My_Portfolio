"use client";

import { useState } from "react";
import Image from "next/image";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowRight, Mail } from "lucide-react";
import { profile, socials } from "@/lib/data";
import Button from "./Button";
import PortraitArt from "./PortraitArt";
import { GithubIcon, LinkedinIcon } from "./BrandIcons";

// three.js is ~600 KB — load it after first paint, never on the server.
const ParticleField = dynamic(() => import("./ParticleField"), { ssr: false });

const socialIcons: Record<string, React.ElementType> = {
  GitHub: GithubIcon,
  LinkedIn: LinkedinIcon,
  Email: Mail,
};

// Rickshaw-hood bands — the game's signature colours.
const BANDS = ["#d7263d", "#1b998b", "#f4d35e", "#2e86de"];

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] as const },
});

function Portrait() {
  const [failed, setFailed] = useState(!profile.avatar);
  return (
    <motion.figure {...rise(0.15)} className="relative mx-auto w-full max-w-[22rem]">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-white/[0.08] bg-panel">
        {!failed ? (
          <Image
            src={profile.avatar}
            alt={profile.name}
            fill
            sizes="(max-width: 640px) 90vw, 352px"
            className="object-cover"
            preload
            onError={() => setFailed(true)}
          />
        ) : (
          <PortraitArt initials={profile.initials} />
        )}
      </div>
      <figcaption className="mt-3 flex items-center justify-between text-[13px] text-muted">
        <span className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4cc38a]" aria-hidden />
          Open to roles
        </span>
        <span>{profile.location}</span>
      </figcaption>
    </motion.figure>
  );
}

export default function Hero({ onEnterRpg }: { onEnterRpg?: () => void }) {
  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <section
      id="hero"
      className="relative flex min-h-[100svh] items-center overflow-hidden px-5 pb-16 pt-28 sm:px-10 lg:px-16"
    >
      <ParticleField />

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-14 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">
        <div>
          <motion.p {...rise(0)} className="font-mono text-[13px] text-muted">
            {profile.university}
          </motion.p>

          <motion.h1
            {...rise(0.05)}
            className="mt-4 font-display text-[40px] font-medium leading-[1.04] tracking-[-0.03em] text-ink sm:text-[56px] lg:text-[68px]"
          >
            {profile.name}
          </motion.h1>

          <motion.p {...rise(0.1)} className="mt-5 text-[18px] leading-7 text-ink/90 sm:text-[20px] sm:leading-[30px]">
            {profile.roles[0]} and {profile.roles[1].toLowerCase()}.
          </motion.p>
          <motion.p {...rise(0.12)} className="mt-2 max-w-xl text-[16px] leading-[26px] text-muted">
            {profile.tagline}
          </motion.p>

          <motion.div {...rise(0.18)} className="mt-9 flex flex-wrap items-center gap-3">
            <Button onClick={() => scrollTo("projects")}>
              See the work
              <ArrowRight size={16} strokeWidth={1.75} />
            </Button>
            <Button variant="secondary" onClick={() => scrollTo("contact")}>
              Get in touch
            </Button>
          </motion.div>

          {onEnterRpg && (
            <motion.button
              {...rise(0.24)}
              onClick={onEnterRpg}
              className="group mt-8 flex w-full max-w-md items-center gap-4 rounded-xl border border-white/[0.08] bg-panel/80 p-3 pr-4 text-left transition-colors duration-150 hover:border-white/[0.16] hover:bg-panel-2"
              aria-label="Play Rickshaw Run, a short game about Forhad"
            >
              <span className="flex h-11 w-11 shrink-0 flex-col overflow-hidden rounded-lg" aria-hidden>
                {BANDS.map((c) => (
                  <span key={c} className="flex-1" style={{ background: c }} />
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium text-ink">Play Rickshaw Run</span>
                <span className="block text-[13px] text-muted">
                  A three-minute ride through Dhaka and my story
                </span>
              </span>
              <ArrowRight
                size={16}
                strokeWidth={1.75}
                className="shrink-0 text-muted transition-[color,transform] duration-150 group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </motion.button>
          )}

          <motion.div {...rise(0.3)} className="mt-8 flex items-center gap-1">
            {socials.map((s) => {
              const Icon = socialIcons[s.label];
              return (
                <a
                  key={s.label}
                  href={s.href}
                  target={s.href.startsWith("http") ? "_blank" : undefined}
                  rel={s.href.startsWith("http") ? "noreferrer" : undefined}
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-white/[0.05] hover:text-ink"
                >
                  {Icon && <Icon width={18} height={18} strokeWidth={1.5} />}
                </a>
              );
            })}
          </motion.div>
        </div>

        <Portrait />
      </div>
    </section>
  );
}
