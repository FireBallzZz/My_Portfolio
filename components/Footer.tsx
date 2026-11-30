"use client";

import { profile } from "@/lib/data";
import { HoodBand } from "./paint/Motifs";

export default function Footer() {
  return (
    <footer className="relative mt-10">
      <HoodBand tassels={false} />
      <div className="bg-ink px-5 pb-20 pt-10 text-panel sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="font-bangla text-[30px] leading-none text-yellow">ধন্যবাদ</p>
            <p className="mt-2 text-[14px] font-semibold text-panel/80">
              © {new Date().getFullYear()} {profile.name}. Hand-painted in Dhaka, one pixel at a time.
            </p>
          </div>
          <a
            href="#hero"
            className="plate plate-press inline-flex h-11 items-center rounded-xl bg-yellow px-5 text-[14px] font-extrabold text-ink"
          >
            Back to the top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
