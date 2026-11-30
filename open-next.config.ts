// @ts-nocheck
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = defineCloudflareConfig({
  queue: "direct",
});
config.buildCommand = "npx next build";

export default config;
