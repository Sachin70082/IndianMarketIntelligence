# Cloudflare Pages Deployment Settings

### Cloudflare Pages Dashboard Settings

In your Cloudflare Dashboard under **Workers & Pages** -> Select your Project -> **Settings** -> **Builds & deployments**:

| Field | Setting | Note |
| :--- | :--- | :--- |
| **Framework preset** | `None` | |
| **Build command** | `npm run build` | Runs OpenNext build + Wrangler 3 runtime patches |
| **Build output directory** | `.open-next` | Matches `pages_build_output_dir` in `wrangler.toml` |
| **Root directory** | *(Leave **EMPTY**)* | |

---

### Production Token Environment Variable (`UPSTOX_ANALYTICS_TOKEN`)

Because this repository includes `wrangler.toml`, Cloudflare Pages manages plaintext variables from `wrangler.toml` and ignores Dashboard **Text** variables.

Save your token as an encrypted **Secret**:

**Option A — Cloudflare Dashboard (Recommended):**
1. Go to **Settings -> Environment variables** (or **Variables and Secrets**).
2. Add `UPSTOX_ANALYTICS_TOKEN` with **Type = Secret** (encrypted) for both **Production** and **Preview**.
3. Trigger a fresh deployment (or retry the latest deployment) so the secret binds at runtime.

**Option B — Wrangler CLI:**
```powershell
npx wrangler pages secret put UPSTOX_ANALYTICS_TOKEN --project-name indiantrade
```
