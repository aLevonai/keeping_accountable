"use client";

import { useEffect } from "react";

// One page-scroll lock shared by every overlay (sheets, the journal lightbox).
//
// Each overlay used to save and restore `document.body.style.overflow` on its
// own. When two were open at once (the delete-confirm sheet on top of the
// lightbox) and closed in the same render, the last one to clean up could
// restore the *other* overlay's "hidden" — leaving the page stuck unable to
// scroll until the app was relaunched. A counter makes the order irrelevant:
// the page is locked while any overlay is open and unlocked when the last
// one closes.
let locks = 0;
let saved = "";

function lock() {
  if (locks++ === 0) {
    saved = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
}

function unlock() {
  locks = Math.max(0, locks - 1);
  if (locks === 0) document.body.style.overflow = saved === "hidden" ? "" : saved;
}

export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    lock();
    return unlock;
  }, [active]);
}
