import { useEffect } from "react";

export function CursorGlow() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(hover: none)").matches) return;

    const el = document.createElement("div");
    el.setAttribute("aria-hidden", "true");
    el.style.cssText = [
      "position:fixed",
      "top:0",
      "left:0",
      "width:520px",
      "height:520px",
      "pointer-events:none",
      "z-index:9",
      "transform:translate3d(-50%,-50%,0)",
      "border-radius:50%",
      "opacity:0",
      "transition:opacity 200ms ease-out",
      "background:radial-gradient(circle, oklch(0.7 0.22 275 / 0.18), oklch(0.65 0.2 240 / 0.10) 40%, transparent 70%)",
      "filter:blur(20px)",
      "mix-blend-mode:screen",
    ].join(";");
    document.body.appendChild(el);

    let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
    const loop = () => {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      el.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`;
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (el.style.opacity === "0") el.style.opacity = "1";
    };
    const onLeave = () => { el.style.opacity = "0"; };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      el.remove();
    };
  }, []);

  return null;
}
