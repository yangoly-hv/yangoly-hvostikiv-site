"use client";

import { useEffect, useState } from "react";

import type { JarProgress } from "@/features/collections/model/types";

export type JarProgressState =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "ready"; progress: JarProgress }
  | { state: "error" };

const isJarProgress = (value: unknown): value is JarProgress => {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return (
    typeof data.balanceUah === "number" &&
    Number.isFinite(data.balanceUah) &&
    (data.goalUah === null || (typeof data.goalUah === "number" && Number.isFinite(data.goalUah)))
  );
};

/** Live jar balance from /api/monobank/jar/[id] (CDN-cached, no ISR). */
export function useJarProgress(longJarId: string | null): JarProgressState {
  const [result, setResult] = useState<JarProgressState>(
    longJarId ? { state: "loading" } : { state: "idle" },
  );

  useEffect(() => {
    if (!longJarId) return;
    const controller = new AbortController();

    fetch(`/api/monobank/jar/${encodeURIComponent(longJarId)}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        setResult(isJarProgress(data) ? { state: "ready", progress: data } : { state: "error" });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setResult({ state: "error" });
      });

    return () => controller.abort();
  }, [longJarId]);

  return result;
}
