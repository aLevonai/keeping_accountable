"use client";

import { useRef, useState } from "react";
import { RefreshCw } from "lucide-react";

const THRESHOLD = 72; // px of pull needed to trigger refresh

// The pull follows the finger by writing styles straight to the DOM. Setting
// React state on every touchmove re-rendered the whole page under it (every
// tab's content is a child here) 60+ times a second, which made pulls stutter.
export function PullToRefresh({
  onRefresh,
  children,
}: {
  onRefresh: () => Promise<void>;
  children: React.ReactNode;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const active = useRef(false);
  const distance = useRef(0);
  const indicator = useRef<HTMLDivElement>(null);
  const icon = useRef<SVGSVGElement>(null);

  function paint(d: number, animate: boolean) {
    distance.current = d;
    const el = indicator.current;
    const ic = icon.current;
    if (!el || !ic) return;
    const progress = Math.min(d / THRESHOLD, 1);
    el.style.transition = animate ? "height 0.2s ease" : "none";
    el.style.height = `${d}px`;
    ic.style.opacity = String(progress);
    ic.style.transform = `rotate(${progress * 270}deg)`;
  }

  function onTouchStart(e: React.TouchEvent) {
    if (window.scrollY <= 0 && !refreshing) {
      startY.current = e.touches[0].clientY;
      active.current = true;
    }
  }

  function onTouchMove(e: React.TouchEvent) {
    if (!active.current) return;
    const delta = e.touches[0].clientY - startY.current;
    // resist: pull feels heavier the further you go
    paint(delta > 0 ? Math.min(delta * 0.45, THRESHOLD + 16) : 0, false);
  }

  async function onTouchEnd() {
    if (!active.current) return;
    active.current = false;
    if (distance.current >= THRESHOLD) {
      paint(THRESHOLD, true);
      setRefreshing(true);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
      }
    }
    paint(0, true);
  }

  return (
    <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
      {/* Pull indicator */}
      <div ref={indicator} className="flex items-center justify-center overflow-hidden" style={{ height: 0 }}>
        <RefreshCw
          ref={icon}
          size={20}
          className={`text-primary ${refreshing ? "animate-spin" : ""}`}
          style={{ opacity: 0 }}
        />
      </div>

      {children}
    </div>
  );
}
