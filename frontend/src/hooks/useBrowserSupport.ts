import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const server = () => false;

/**
 * True when `check()` passes in the browser. It is false on the server and during
 * hydration, so the first render always matches and nothing flickers.
 * `check` must be a stable function (declare it at module level).
 */
export function useBrowserSupport(check: () => boolean): boolean {
  return useSyncExternalStore(subscribe, check, server);
}
