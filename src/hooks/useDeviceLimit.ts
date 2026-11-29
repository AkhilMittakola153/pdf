"use client";

// File size limit that depends on the device: higher on computers, lower on
// phones and low-memory devices (see isLowMemoryDevice). The pre-built page
// and the first render use the lower limit, so there is no hydration mismatch.
import { useSyncExternalStore } from "react";
import { isLowMemoryDevice } from "@/lib/files";

const subscribe = () => () => {}; // the device doesn't change while the page is open

export function useDeviceLimitMB(computerMB: number, phoneMB: number): number {
  return useSyncExternalStore(
    subscribe,
    () => (isLowMemoryDevice() ? phoneMB : computerMB),
    () => phoneMB,
  );
}
