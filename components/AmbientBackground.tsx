/** Fixed backdrop: the void colour with a faint grid fading out from the top. */
export default function AmbientBackground() {
  return (
    <div className="fixed inset-0 -z-50 bg-void" aria-hidden="true">
      <div className="ambient-grid absolute inset-x-0 top-0 h-[120vh]" />
    </div>
  );
}
