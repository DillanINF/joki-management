"use client";

import { useSyncExternalStore } from "react";

const subscribeNoop = () => () => {};
let cachedClientNow: Date | null = null;

function getClientNow(): Date {
  if (!cachedClientNow) {
    cachedClientNow = new Date();
  }
  return cachedClientNow;
}

const getServerNow = () => null;

/**
 * Returns the browser's current Date after hydration without triggering
 * Next.js prerender clock errors or SSR/client timezone mismatches.
 */
export function useClientNow(): Date | null {
  return useSyncExternalStore(subscribeNoop, getClientNow, getServerNow);
}
