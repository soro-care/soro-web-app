'use client';
import { useSyncExternalStore } from 'react';
const subscribe = () => () => {};
/** Stable hydration snapshot, shared by UI that depends on browser state. */
export function useMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
