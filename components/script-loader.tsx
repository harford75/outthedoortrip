"use client";

import { useEffect } from "react";
import { PAGE_SCRIPT } from "@/lib/page-script";

// Injects the page's original behaviour script once, after the markup is in
// the DOM — the same position it occupied at the end of the original page.
export default function ScriptLoader() {
  useEffect(() => {
    const s = document.createElement("script");
    s.textContent = PAGE_SCRIPT;
    document.body.appendChild(s);
    return () => {
      s.remove();
    };
  }, []);
  return null;
}
