import clsx from "clsx";

type Variant = "primary" | "secondary" | "ghost";

const styles: Record<Variant, string> = {
  primary:
    "bg-ink text-void shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:bg-white",
  secondary:
    "border border-white/[0.09] bg-panel-2 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-white/[0.06]",
  ghost: "text-muted hover:text-ink",
};

type Common = {
  variant?: Variant;
  size?: "md" | "sm";
  className?: string;
  children: React.ReactNode;
};

const base = (variant: Variant, size: "md" | "sm", className?: string) =>
  clsx(
    "inline-flex items-center justify-center gap-2 rounded-[10px] font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.98]",
    size === "md" ? "h-11 px-5 text-[14px]" : "h-9 px-3.5 text-[13px]",
    styles[variant],
    className
  );

/** Plain, quiet button. Renders an <a> when given `href`. */
export default function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: Common &
  (
    | ({ href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "className">)
    | ({ href?: undefined } & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className">)
  )) {
  if ("href" in rest && rest.href) {
    const { href, ...a } = rest as React.AnchorHTMLAttributes<HTMLAnchorElement>;
    const external = href!.startsWith("http");
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noreferrer" : undefined}
        className={base(variant, size, className)}
        {...a}
      >
        {children}
      </a>
    );
  }
  return (
    <button
      type="button"
      className={base(variant, size, className)}
      {...(rest as React.ButtonHTMLAttributes<HTMLButtonElement>)}
    >
      {children}
    </button>
  );
}
