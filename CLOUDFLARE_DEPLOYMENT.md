# Cloudflare Deployment Guide (Pages & Workers)

This project is fully configured and ready for automated Git builds and deployments on **Cloudflare Pages** and **Cloudflare Workers**.

---

## Option 1: Cloudflare Pages (Recommended - Fastest & Easiest via Git)

When you push this repository to GitHub/GitLab, you can connect it directly in Cloudflare Pages.

### 1. In the Cloudflare Dashboard
1. Go to **Workers & Pages** $\rightarrow$ **Overview** $\rightarrow$ Click **Create Application**.
2. Select the **Pages** tab $\rightarrow$ Click **Connect to Git**.
3. Select your repository: `IndianMarketIntelligence` (or your repository name).
4. Click **Begin setup**.

### 2. Build Configuration Settings
* **Project Name**: `indiantrade` (or your choice)
* **Production Branch**: `main`
* **Framework Preset**: `Next.js`
* **Build Command**: 
  ```bash
  npm run pages:build
  ```
  *(or `npx @cloudflare/next-on-pages`)*
* **Build Output Directory**: 
  ```text
  .vercel/output/static
  ```
* **Root Directory**: `/` (Leave as default)

### 3. Environment Variables (Critical for Upstox Real-Time Feeds)
Under **Environment Variables (Advanced)** $\rightarrow$ Add:
| Variable Name | Value / Description |
| :--- | :--- |
| `NODE_VERSION` | `20` *(Ensures Node.js 20+ runtime)* |
| `UPSTOX_ANALYTICS_TOKEN` | Your live Upstox access token from Developer Apps |
| `UPSTOX_API_KEY` | Your Upstox API key (optional) |
| `UPSTOX_API_SECRET` | Your Upstox API secret (optional) |

### 4. Compatibility Flag
Under **Settings** $\rightarrow$ **Functions** $\rightarrow$ **Compatibility Flags**:
* Make sure `nodejs_compat` is enabled (automatically read from `wrangler.toml` and `wrangler.jsonc`).

Click **Save and Deploy**. Cloudflare will automatically build and publish your Next.js application at `https://<your-project>.pages.dev`!

---

## Option 2: Cloudflare Workers (via OpenNext or Wrangler CLI)

If you prefer deploying as a Cloudflare Worker:

### Local Preview
```bash
npm run pages:preview
```

### Direct Deploy to Cloudflare via CLI
Make sure you are logged in:
```bash
npx wrangler login
```
Then deploy:
```bash
npm run pages:deploy
```

---

## Project Cloudflare Files Reference
* [`wrangler.jsonc`](./wrangler.jsonc): Modern Cloudflare configuration defining `compatibility_flags: ["nodejs_compat"]` and `pages_build_output_dir: ".vercel/output/static"`.
* [`wrangler.toml`](./wrangler.toml): TOML equivalent configuration for backwards compatibility with any Cloudflare CLI tooling.
* [`.node-version`](./.node-version): Tells Cloudflare's build container to automatically use Node.js 20.
* [`cloudflare-env.d.ts`](./cloudflare-env.d.ts): TypeScript declarations for Cloudflare edge worker environment variables.
* [`package.json`](./package.json): Added `pages:build`, `pages:preview`, `pages:deploy`, `open-next:build`, and `deploy` scripts.
