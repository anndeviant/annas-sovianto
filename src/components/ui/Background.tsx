/**
 * Backdrop: three soft radial gradients (blue, navy, amber) drifting slowly,
 * floating dust (like the v1 particles) and grain.
 * Gradients are already soft, so no CSS blur filter is needed (blur on large
 * layers is one of the most expensive things a page can do while scrolling).
 *
 * Dust: three tiny tiled SVGs (public/bg/dust-*.svg, 640px tiles, 1-3px dots at
 * 15-55% opacity) that each slide one tile length in their own direction and
 * loop seamlessly. Only a transform animates, so the GPU does it all: no
 * per-frame JavaScript, unlike the canvas particles in v1.
 */
export default function Background() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="aurora-layer aurora-a absolute -right-[15vw] -top-[25vh] size-[75vw] max-h-[1000px] max-w-[1000px] rounded-full bg-[radial-gradient(circle,rgba(1,53,101,0.6),rgba(1,53,101,0)_62%)]" />
      <div className="aurora-layer aurora-b absolute -bottom-[30vh] -left-[20vw] size-[70vw] max-h-[950px] max-w-[950px] rounded-full bg-[radial-gradient(circle,rgba(0,29,61,0.85),rgba(0,29,61,0)_62%)]" />
      <div className="aurora-layer aurora-c absolute left-[30vw] top-[40vh] size-[50vw] max-h-[700px] max-w-[700px] rounded-full bg-[radial-gradient(circle,rgba(255,195,0,0.05),rgba(255,195,0,0)_62%)]" />
      <div className="dust-layer dust-1" />
      <div className="dust-layer dust-2" />
      <div className="dust-layer dust-3" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,3,10,0.75)_100%)]" />
      <div className="grain absolute inset-0" />
    </div>
  );
}
