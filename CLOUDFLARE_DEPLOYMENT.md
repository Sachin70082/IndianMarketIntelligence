# Cloudflare Deployment Guide (Next.js 16 + OpenNext on Cloudflare Workers)

This project runs **Next.js 16** with **OpenNext (`@opennextjs/cloudflare`)** for deployment on **Cloudflare Workers**.

---

## Why OpenNext Instead of Legacy `next-on-pages`?
The previous build error:
```text
npm error Could not resolve dependency:
npm error peer next@">=14.3.0 && <=15.5.2" from @cloudflare/next-on-pages@1.13.16
```
occurred because `@cloudflare/next-on-pages` is a legacy adapter that only supports Next.js $\le 15.5.2$. 

Cloudflare and Next.js officially recommend and maintain **OpenNext (`@opennextjs/cloudflare`)** for **Next.js 16** applications with full App Router, React Server Components, and dynamic API streaming support.

---

## Deploying to Cloudflare via Git (Automated CI/CD)

### 1. In Cloudflare Dashboard
1. Go to **Workers & Pages** $\rightarrow$ Click **Create Application**.
2. Select **Workers** (or **Pages** if connecting via Pages Git).
3. Click **Connect to Git** and choose this repository: `IndianMarketIntelligence`.

### 2. Build Configuration Settings
* **Framework Preset**: `None` / `Custom` *(or select Next.js)*
* **Build Command**:
  ```bash
  npx @opennextjs/cloudflare build
  ```
  *(or `npm run build:worker`)*
* **Deploy Command**:
  ```bash
  npx wrangler deploy
  ```
* **Build Output Directory**:
  ```text
  .open-next/assets
  ```
* **Root Directory**: `/`

### 3. Environment Variables
Under **Settings** $\rightarrow$ **Variables & Secrets** (or during setup):
| Variable Name | Value / Description |
| :--- | :--- |
| `NODE_VERSION` | `20` *(Ensures Node.js 20+ build container)* |
| `UPSTOX_ANALYTICS_TOKEN` | Your live Upstox access token from Developer Apps |
| `UPSTOX_API_KEY` | Your Upstox API key (optional) |
| `UPSTOX_API_SECRET` | Your Upstox API secret (optional) |

### 4. Compatibility Flags
Defined automatically in [`wrangler.jsonc`](./wrangler.jsonc):
* `compatibility_date`: `2024-09-23`
* `compatibility_flags`: `["nodejs_compat"]`

---

## Files Added For Cloudflare
* [`.npmrc`](./.npmrc): Configures `legacy-peer-deps=true` so `npm clean-install` never halts on peer dependency warnings.
* [`open-next.config.ts`](./open-next.config.ts): Cloudflare OpenNext runtime adapter configuration.
* [`wrangler.jsonc`](./wrangler.jsonc): Points `main` to `.open-next/worker.js` and `assets` to `.open-next/assets`.
* [`.node-version`](./.node-version): Tells Cloudflare's build machine to use Node.js 20.
* [`cloudflare-env.d.ts`](./cloudflare-env.d.ts): TypeScript declarations for worker environments.
