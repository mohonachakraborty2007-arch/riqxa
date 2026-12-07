/** Fixed, decorative background. Plain CSS, so it needs no extra files. We can swap in an animated one later. */
export function PageBackground() {
  return (
    <div aria-hidden="true" className="fixed inset-0 z-0 bg-page">
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "radial-gradient(60% 50% at 15% 10%, #e9d9e1 0%, transparent 70%), radial-gradient(50% 45% at 85% 20%, #c5a8b6 0%, transparent 70%), radial-gradient(60% 50% at 50% 100%, #e9d9e1 0%, transparent 70%)",
        }}
      />
      <div className="absolute inset-0 bg-page/50" />
    </div>
  );
}
