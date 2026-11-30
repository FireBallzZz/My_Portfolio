"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowDown, Mail, Play } from "lucide-react";
import { profile, socials } from "@/lib/data";
import TypingText from "./TypingText";
import PortraitArt from "./PortraitArt";
import { GithubIcon, LinkedinIcon } from "./BrandIcons";
import { Flower, HoodBand, Leaf, PAINTS, PlateButton } from "./paint/Motifs";

const socialIcons: Record<string, React.ElementType> = {
  GitHub: GithubIcon,
  LinkedIn: LinkedinIcon,
  Email: Mail,
};

/** Each letter drops in on a string, like a painter hanging sign letters.
 *  Words stay together but may wrap onto the next line on small screens. */
function HungLetters({ text, className, delay = 0 }: { text: string; className?: string; delay?: number }) {
  let n = 0;
  return (
    <span className={className} aria-hidden>
      {text.split(" ").map((word, wi) => (
        <span key={wi} className="inline-block whitespace-nowrap">
          {Array.from(word).map((ch) => {
            const i = n++;
            return (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ y: -70, rotate: i % 2 ? 18 : -18, opacity: 0 }}
                animate={{ y: 0, rotate: 0, opacity: 1 }}
                transition={{ type: "spring", stiffness: 260, damping: 11, delay: delay + i * 0.045 }}
                whileHover={{ y: -8, rotate: i % 2 ? 6 : -6, transition: { type: "spring", stiffness: 500, damping: 10 } }}
              >
                {ch}
              </motion.span>
            );
          })}
          {wi < text.split(" ").length - 1 && <span className="inline-block w-[0.35em]" />}
        </span>
      ))}
    </span>
  );
}

/** Portrait in a rickshaw-art medallion: sunburst rays, punched-tin oval,
 *  a garland of flowers and a ribbon — the way film stars are painted on
 *  the back of Dhaka rickshaws. */
function Medallion() {
  const [failed, setFailed] = useState(!profile.avatar);
  const garland = 12;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, rotate: -6 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{ type: "spring", stiffness: 90, damping: 14, delay: 0.2 }}
      className="relative mx-auto aspect-square w-[19rem] sm:w-[24rem] lg:w-[27rem]"
    >
      {/* sunburst */}
      <div className="plate absolute inset-0 overflow-hidden rounded-full">
        <div className="sunburst absolute -inset-1/4" />
        <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(255,250,240,0.0) 40%, rgba(255,122,26,0.25) 100%)" }} />
      </div>

      {/* oval medallion with tin trim */}
      <div className="animate-float absolute inset-[13%_19%_15%_19%]">
        <div className="tin h-full w-full rounded-[50%] p-[10px] shadow-[6px_6px_0_#1c1530]">
          <div className="relative h-full w-full overflow-hidden rounded-[50%] border-2 border-ink bg-sky">
            {!failed ? (
              <Image
                src={profile.avatar}
                alt={profile.name}
                fill
                sizes="(max-width: 640px) 200px, 300px"
                className="object-cover"
                preload
                onError={() => setFailed(true)}
              />
            ) : (
              <PortraitArt initials={profile.initials} />
            )}
          </div>
        </div>
      </div>

      {/* garland of flowers and leaves around the oval */}
      {Array.from({ length: garland }).map((_, i) => {
        const a = (i / garland) * Math.PI * 2 - Math.PI / 2;
        const x = 50 + Math.cos(a) * 34;
        const y = 50 + Math.sin(a) * 39;
        const flower = i % 2 === 0;
        const colors = [PAINTS.pink, PAINTS.red, PAINTS.yellow, PAINTS.blue, PAINTS.orange, PAINTS.pink];
        return (
          <div
            key={i}
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            {flower ? (
              <Flower size={i % 4 === 0 ? 46 : 38} petal={colors[(i / 2) % colors.length]} delay={0.6 + i * 0.06} />
            ) : (
              <Leaf size={26} rotate={(a * 180) / Math.PI + 90} />
            )}
          </div>
        );
      })}

      {/* ribbon */}
      <motion.svg
        viewBox="0 0 300 60"
        className="absolute -bottom-2 left-1/2 w-[86%] -translate-x-1/2"
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ type: "spring", stiffness: 120, damping: 14, delay: 1.2 }}
        aria-hidden
      >
        <path d="M10 18 L40 18 L40 48 L10 48 L22 33 Z" fill="#a51c2f" stroke={PAINTS.ink} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M290 18 L260 18 L260 48 L290 48 L278 33 Z" fill="#a51c2f" stroke={PAINTS.ink} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M34 10 Q150 -2 266 10 L266 42 Q150 30 34 42 Z" fill={PAINTS.red} stroke={PAINTS.ink} strokeWidth="2.5" strokeLinejoin="round" />
        <text x="150" y="31" textAnchor="middle" fontFamily="var(--font-bungee)" fontSize="15" fill={PAINTS.cream}>
          DHAKA · BANGLADESH
        </text>
      </motion.svg>
    </motion.div>
  );
}

export default function Hero({ onEnterRpg }: { onEnterRpg?: () => void }) {
  const [first, ...rest] = profile.name.split(" ");
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <section id="hero" className="relative overflow-hidden pb-24">
      {/* the hood we're riding under */}
      <HoodBand className="pt-0" />

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-5 pt-28 sm:px-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-6 lg:px-6 lg:pt-32">
        <div className="relative z-10">
          <motion.p
            initial={{ opacity: 0, x: -20, rotate: -6 }}
            animate={{ opacity: 1, x: 0, rotate: -4 }}
            transition={{ type: "spring", stiffness: 160, damping: 14 }}
            className="flex items-baseline gap-3"
          >
            <span className="font-bangla text-[40px] leading-none text-teal">স্বাগতম</span>
            <span className="text-[16px] font-bold text-ink">welcome, I&rsquo;m</span>
          </motion.p>

          <h1 className="mt-3 font-shade leading-[0.95] text-red" aria-label={profile.name}>
            <HungLetters text={first} className="block text-[52px] sm:text-[92px] lg:text-[104px]" delay={0.1} />
            <HungLetters text={rest.join(" ")} className="block text-[34px] text-blue sm:text-[50px] lg:text-[56px]" delay={0.45} />
          </h1>

          <motion.div
            initial={{ opacity: 0, scaleX: 0 }}
            animate={{ opacity: 1, scaleX: 1 }}
            transition={{ duration: 0.5, delay: 1.0, ease: [0.22, 1, 0.36, 1] }}
            className="plate mt-6 inline-flex origin-left -rotate-1 rounded-lg bg-yellow px-4 py-2"
          >
            <span className="text-[18px] font-extrabold text-ink sm:text-[22px]">
              <TypingText words={profile.roles} />
            </span>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1.1 }}
            className="mt-6 max-w-xl text-[17px] font-medium leading-7 text-ink/80"
          >
            {profile.tagline}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1.25 }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <PlateButton color={PAINTS.red} textColor={PAINTS.cream} onClick={() => scrollTo("projects")} cursorText="see">
              See my work <ArrowDown size={18} strokeWidth={2.5} />
            </PlateButton>
            <PlateButton color={PAINTS.yellow} onClick={() => scrollTo("contact")} cursorText="hi">
              Say hello
            </PlateButton>
          </motion.div>

          {onEnterRpg && (
            <motion.button
              initial={{ opacity: 0, y: 16, rotate: 2 }}
              animate={{ opacity: 1, y: 0, rotate: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 14, delay: 1.4 }}
              whileHover={{ rotate: 0, scale: 1.02 }}
              onClick={onEnterRpg}
              data-cursor-text="ride"
              className="plate plate-press group mt-8 flex w-full max-w-md items-center gap-4 rounded-2xl bg-blue p-3 pr-5 text-left text-panel"
              aria-label="Play Rickshaw Run, a short game about Forhad"
            >
              <span className="flex h-14 w-14 shrink-0 flex-col overflow-hidden rounded-xl border-2 border-ink" aria-hidden>
                {[PAINTS.red, PAINTS.teal, PAINTS.yellow, PAINTS.pink].map((c) => (
                  <span key={c} className="flex-1" style={{ background: c }} />
                ))}
              </span>
              <span className="min-w-0 flex-1">
                <span className="sign sign-sm block text-[18px] leading-tight text-yellow">Rickshaw Run</span>
                <span className="mt-1 block text-[13px] font-semibold text-panel/90">
                  Pedal through Dhaka at night. Six fares, my whole story.
                </span>
              </span>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-yellow text-ink transition-transform duration-200 group-hover:scale-110">
                <Play size={16} fill="currentColor" />
              </span>
            </motion.button>
          )}

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6 }}
            className="mt-8 flex items-center gap-3"
          >
            {socials.map((s, i) => {
              const Icon = socialIcons[s.label];
              return (
                <motion.a
                  key={s.label}
                  href={s.href}
                  target={s.href.startsWith("http") ? "_blank" : undefined}
                  rel={s.href.startsWith("http") ? "noreferrer" : undefined}
                  aria-label={s.label}
                  whileHover={{ rotate: i % 2 ? 12 : -12, y: -3 }}
                  className="plate flex h-11 w-11 items-center justify-center rounded-full text-ink"
                  style={{ background: [PAINTS.pink, PAINTS.sky, PAINTS.yellow][i % 3] }}
                >
                  {Icon && <Icon width={18} height={18} strokeWidth={2} />}
                </motion.a>
              );
            })}
          </motion.div>
        </div>

        <Medallion />
      </div>
    </section>
  );
}
