/// <reference types="@cloudflare/workers-types" />

declare global {
  namespace NodeJS {
    interface ProcessEnv {
      UPSTOX_ANALYTICS_TOKEN?: string;
      UPSTOX_API_KEY?: string;
      UPSTOX_API_SECRET?: string;
      UPSTOX_REDIRECT_URI?: string;
      NODE_ENV?: "development" | "production" | "test";
    }
  }
}

export {};
