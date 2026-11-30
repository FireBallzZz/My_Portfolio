import { profile } from "@/lib/data";

export default function Footer() {
  return (
    <footer className="border-t border-white/[0.07] px-5 py-8 sm:px-10 lg:px-16">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 text-[13px] text-muted sm:flex-row sm:items-center">
        <p>
          © {new Date().getFullYear()} {profile.name}
        </p>
        <a href="#hero" className="transition-colors duration-150 hover:text-ink">
          Back to top
        </a>
      </div>
    </footer>
  );
}
