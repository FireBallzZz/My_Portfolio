import { Mail, ArrowUpRight } from "lucide-react";
import { profile, socials } from "@/lib/data";
import SectionTag from "./SectionTag";
import Button from "./Button";
import Reveal from "./Reveal";
import { GithubIcon, LinkedinIcon } from "./BrandIcons";

const icons: Record<string, React.ElementType> = {
  GitHub: GithubIcon,
  LinkedIn: LinkedinIcon,
  Email: Mail,
};

function displayValue(href: string) {
  if (href.startsWith("mailto:")) return href.replace("mailto:", "");
  return href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}

export default function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="relative px-5 py-20 sm:px-10 sm:py-24 lg:px-16 lg:py-28"
    >
      <div className="mx-auto max-w-5xl">
        <SectionTag index="05" stage="output" title="Contact" />

        <Reveal className="mt-10 grid grid-cols-1 gap-10 rounded-2xl border border-white/[0.08] bg-panel p-6 sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="flex flex-col gap-6">
            <h3
              id="contact-heading"
              className="font-display text-[28px] font-medium leading-tight tracking-[-0.01em] text-ink sm:text-[34px]"
            >
              Let&rsquo;s build something worth shipping
            </h3>
            <p className="max-w-sm text-[16px] leading-[26px] text-muted">
              Open to research collaborations, backend and full-stack roles. I
              usually reply within a day.
            </p>
            <p className="font-mono text-[13px] text-muted">
              {profile.location} · GMT+6
            </p>
            <div>
              <Button href={`mailto:${profile.email}`}>
                <Mail size={16} strokeWidth={1.75} />
                Email me
              </Button>
            </div>
          </div>

          <ul className="flex flex-col divide-y divide-white/[0.07] self-start overflow-hidden rounded-xl border border-white/[0.08]">
            {socials.map((social) => {
              const Icon = icons[social.label] ?? ArrowUpRight;
              const external = social.href.startsWith("http");
              return (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target={external ? "_blank" : undefined}
                    rel={external ? "noreferrer" : undefined}
                    className="group flex items-center gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-white/[0.03]"
                  >
                    <Icon width={18} height={18} strokeWidth={1.5} className="shrink-0 text-muted" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12px] text-muted">{social.label}</span>
                      <span className="block truncate text-[14px] text-ink">
                        {displayValue(social.href)}
                      </span>
                    </span>
                    <ArrowUpRight
                      size={16}
                      strokeWidth={1.5}
                      className="shrink-0 text-muted transition-colors duration-150 group-hover:text-ink"
                    />
                  </a>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
