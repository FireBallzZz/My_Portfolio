type SectionTagProps = {
  index: string;
  /** Pipeline stage — the page reads like an ML pipeline, input to output. */
  stage: string;
  title: string;
  /** Id for the heading so the section's aria-labelledby resolves. */
  id?: string;
};

export default function SectionTag({ index, stage, title, id }: SectionTagProps) {
  return (
    <div className="mb-5 flex flex-col gap-3">
      <p className="font-mono text-[12px] text-muted">
        <span className="tabular-nums text-cyan">{index}</span> · {stage.replace(/_/g, " ")}
      </p>
      <h2
        id={id}
        className="font-display text-[32px] font-medium leading-[1.1] tracking-[-0.02em] text-ink sm:text-[40px] md:text-[48px]"
      >
        {title}
      </h2>
    </div>
  );
}
