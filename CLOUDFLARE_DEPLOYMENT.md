# Cloudflare Pages Simple Deployment Settings

Your repository is now configured to use the simple standard Cloudflare Pages configuration:

---

### Cloudflare Pages Dashboard Settings

In your Cloudflare Dashboard under **Workers & Pages** $\rightarrow$ Click your Project $\rightarrow$ **Settings** $\rightarrow$ **Builds & deployments**:

| Field | Setting | Note |
| :--- | :--- | :--- |
| **Framework preset** | `None` / `Custom` | |
| **Build command** | `npm run build` | Runs the automated build pipeline |
| **Build output directory** | `out` | Simple output directory |
| **Root directory** | *(Leave **EMPTY**)* | ⚠️ Do **not** type `out` here. Leave blank or `/` |

---

### Environment Variables
Under **Settings** $\rightarrow$ **Environment variables**:
* `NODE_VERSION` = `20`
* `UPSTOX_ANALYTICS_TOKEN` = `your_token`

---

### How It Works Behind the Scenes
1. When Cloudflare runs `npm run build`:
   * It compiles your Next.js 16 App Router application.
   * Places all static assets (HTML, CSS, JS) into `out/`.
   * Places `_worker.js` into `out/` for Cloudflare Pages Advanced Mode to handle all live `/api/` dynamic requests & SSE streams.
2. Cloudflare Pages uploads `out/` and deploys your application at `https://<project>.pages.dev`.
