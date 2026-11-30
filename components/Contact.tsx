"use client";

import { motion } from "framer-motion";
import { Mail, ArrowUpRight } from "lucide-react";
import { profile, socials } from "@/lib/data";
import { GithubIcon, LinkedinIcon } from "./BrandIcons";
import { Flower, Leaf, PAINTS, PaintHeading, PlateButton } from "./paint/Motifs";

const icons: Record<string, React.ElementType> = {
  GitHub: GithubIcon,
  LinkedIn: LinkedinIcon,
  Email: Mail,
};
const LINK_COLORS = [PAINTS.sky, PAINTS.pink, PAINTS.yellow];

function displayValue(href: string) {
  if (href.startsWith("mailto:")) return href.replace("mailto:", "");
  return href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

export default function Contact() {
  return (
    <section id="contact" aria-labelledby="contact-heading" className="relative px-5 py-24 sm:px-10 lg:px-16 lg:py-28">
      <div className="mx-auto max-w-5xl">
        <PaintHeading bangla="যোগাযোগ" kicker="05 · say hello" title="Contact" color={PAINTS.orange} />

        <motion.div
          initial={{ opacity: 0, y: 40, rotate: -2 }}
          whileInView={{ opacity: 1, y: 0, rotate: -0.5 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ type: "spring", stiffness: 90, damping: 15 }}
          className="relative"
        >
          <div className="absolute -left-5 -top-6 z-10 flex items-end">
            <Flower size={58} petal={PAINTS.red} />
            <Leaf size={30} rotate={40} className="-ml-3" />
          </div>
          <div className="absolute -bottom-6 -right-4 z-10">
            <Flower size={52} petal={PAINTS.blue} delay={0.2} />
          </div>

          <div className="tin rounded-[28px] p-3 shadow-[6px_6px_0_#1c1530]">
            <div className="grid grid-cols-1 gap-10 rounded-[20px] border-2 border-ink bg-teal p-7 text-panel sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="flex flex-col gap-6">
                <p className="font-bangla text-[44px] leading-none text-yellow sm:text-[56px]">চলো কথা বলি</p>
                <h3 id="contact-heading" className="sign sign-sm text-[28px] leading-[1.1] text-panel sm:text-[36px]">
                  Let&rsquo;s build something worth shipping
                </h3>
                <p className="max-w-sm text-[16px] font-semibold leading-[26px] text-panel/90">
                  Open to research collaborations, backend and full-stack roles. I usually reply within a day.
                </p>
                <p className="font-mono text-[13px] text-panel/80">{profile.location} · GMT+6</p>
                <div>
                  <PlateButton href={`mailto:${profile.email}`} color={PAINTS.yellow} cursorText="send">
                    <Mail size={18} strokeWidth={2.5} /> Email me
                  </PlateButton>
                </div>
              </div>

              <ul className="flex flex-col gap-4 self-center">
                {socials.map((social, i) => {
                  const Icon = icons[social.label] ?? ArrowUpRight;
                  const external = social.href.startsWith("http");
                  return (
                    <motion.li
                      key={social.label}
                      initial={{ opacity: 0, x: 40 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ type: "spring", stiffness: 160, damping: 16, delay: 0.1 + i * 0.08 }}
                    >
                      <a
                        href={social.href}
                        target={external ? "_blank" : undefined}
                        rel={external ? "noreferrer" : undefined}
                        className="plate plate-press group flex items-center gap-3 rounded-xl px-4 py-3 text-ink"
                        style={{ background: LINK_COLORS[i % LINK_COLORS.length] }}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-panel">
                          <Icon width={18} height={18} strokeWidth={2} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12px] font-extrabold uppercase tracking-wider">{social.label}</span>
                          <span className="block truncate text-[14px] font-semibold">{displayValue(social.href)}</span>
                        </span>
                        <ArrowUpRight size={18} strokeWidth={2.5} className="shrink-0 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </a>
                    </motion.li>
                  );
                })}
              </ul>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
