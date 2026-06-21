// ============================================================
// Vite Environment Type Declarations
// Tells TypeScript about Vite's special imports
// ============================================================

/// <reference types="vite/client" />

// Declare CSS module imports (so TS doesn't complain about .css imports)
declare module '*.css' {
  const content: string;
  export default content;
}

// Declare Vite PWA virtual module
declare module 'virtual:pwa-register' {
  export interface RegisterSWOptions {
    immediate?: boolean;
    onNeedRefresh?: () => void;
    onOfflineReady?: () => void;
    onRegisteredSW?: (
      swUrl: string,
      registration: ServiceWorkerRegistration | undefined
    ) => void;
    onRegistered?: (
      registration: ServiceWorkerRegistration | undefined
    ) => void;
  }

  export function registerSW(
    options?: RegisterSWOptions
  ): (reloadPage?: boolean) => Promise<void>;
}

// Declare image imports
declare module '*.svg' {
  const content: string;
  export default content;
}

declare module '*.png' {
  const content: string;
  export default content;
}

declare module '*.jpg' {
  const content: string;
  export default content;
}

declare module '*.jpeg' {
  const content: string;
  export default content;
}