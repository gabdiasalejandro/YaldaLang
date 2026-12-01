/**
 * Updates of the installed app. A new service worker installs in the background and waits; the
 * page offers it (`updates`) and only applies it when the person taps «Actualizar», then reloads
 * once into the new version.
 */

/** How often a visible page asks the server for a new `sw.js`. */
export const checkInterval = 30 * 60_000;

type Listener = () => void;
let offered: ServiceWorker | null = null;
let requested = false;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach(listener => listener());

/** State of the «Hay una versión nueva» banner. */
export const updates = {
  available: () => offered !== null,
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  /** Asks the waiting worker to take over; the page reloads when it does. */
  apply() {
    if (!offered) return;
    requested = true;
    offered.postMessage({ type: "SKIP_WAITING" });
  },
  /** Hides the banner; the update waits for the next load or the next new version. */
  dismiss() {
    offered = null;
    requested = false;
    notify();
  },
};

function offer(worker: ServiceWorker) {
  offered = worker;
  notify();
}

/**
 * Registers `/sw.js` and watches for new versions. Checks again when the page becomes visible
 * and every `checkInterval` while it stays visible.
 */
export async function startUpdates(
  container: ServiceWorkerContainer,
  doc: Document,
  reload: () => void,
  every: (run: () => void, ms: number) => void = (run, ms) => void window.setInterval(run, ms),
) {
  let reloaded = false;
  container.addEventListener("controllerchange", () => {
    // The first install also takes control; only a tapped update reloads, and only once.
    if (!requested || reloaded) return;
    reloaded = true;
    reload();
  });
  const registration = await container.register("/sw.js", { updateViaCache: "none" });
  // Without a controller the installed worker is the first one, not an update.
  if (registration.waiting && container.controller) offer(registration.waiting);
  registration.addEventListener("updatefound", () => {
    const worker = registration.installing;
    worker?.addEventListener("statechange", () => {
      if (worker.state === "installed" && container.controller) offer(worker);
    });
  });
  const check = () => {
    if (!doc.hidden) registration.update().catch(() => undefined);
  };
  doc.addEventListener("visibilitychange", check);
  every(check, checkInterval);
}
