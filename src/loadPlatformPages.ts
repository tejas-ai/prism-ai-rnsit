/** A failed ESM download is cached in the current document. A bounded reload
 * obtains the current HTML/asset graph, keeping the deep-link URL intact.
 * Programming errors are not retried and a persistent outage never loops.
 */
export async function loadPlatformPages() {
  try {
    return await import("./pages/PlatformPages");
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const networkFailure =
      /failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed|unable to preload css/i.test(
        message,
      );
    if (networkFailure && navigator.onLine) {
      try {
        const key = "prism:module-recovery";
        const last = Number(sessionStorage.getItem(key)) || 0;
        if (Date.now() - last > 60000) {
          sessionStorage.setItem(key, String(Date.now()));
          console.warn("[PRISM module recovery]", {
            path: location.pathname,
            message,
          });
          location.reload();
          return await new Promise<never>(() => {});
        }
      } catch {
        /* Restricted browser storage: show the normal reload action. */
      }
    }
    throw error;
  }
}
