/** Fixed decorative background: slow colour glows, a faint grid and film grain. Plain CSS, works everywhere. */
export function PageBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-page">
      <div
        className="riqxa-glow-a absolute -left-1/4 -top-1/4 h-[70vh] w-[70vw]"
        style={{ background: "radial-gradient(closest-side, rgba(124,92,255,0.40), transparent)" }}
      />
      <div
        className="riqxa-glow-b absolute -right-1/4 top-1/4 h-[65vh] w-[65vw]"
        style={{ background: "radial-gradient(closest-side, rgba(255,79,216,0.22), transparent)" }}
      />
      <div
        className="riqxa-glow-c absolute -bottom-1/4 left-1/4 h-[60vh] w-[60vw]"
        style={{ background: "radial-gradient(closest-side, rgba(79,155,255,0.20), transparent)" }}
      />
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
        }}
      />
      <div className="riqxa-grain absolute inset-0 opacity-[0.12]" />
    </div>
  );
}
