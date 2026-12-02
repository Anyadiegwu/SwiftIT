"use client";

import { useEffect, useRef } from "react";

export function ScrollAnchor() {
  const anchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    anchorRef.current?.scrollIntoView({ block: "end" });
  }, []);

  return <div ref={anchorRef} aria-hidden="true" />;
}
