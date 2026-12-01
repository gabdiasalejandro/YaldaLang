/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of apps/api. Unset: the app has no accounts and never calls the network for them. */
  readonly VITE_API_URL?: string;
}

/** Build identifier shown in Ajustes: git short hash and build time (UTC), set by vite.config.ts. */
declare const __APP_VERSION__: string;
