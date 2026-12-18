const local = process.env.SITE_TARGET === "cloudflare";
const staging = process.env.SITE_TARGET === "staging";
const worker = local || staging;
const basePath = worker ? "" : process.env.NEXT_PUBLIC_BASE_PATH || "";
if (basePath && !/^\/[a-zA-Z0-9_-]+$/.test(basePath))
  throw new Error("Use a single repository name, e.g. /lgmgna");
export default {
  // The local inbox, intake endpoint and emulated R2 route use .js and .jsx.
  ...(local ? {} : { pageExtensions: ["ts", "tsx"] }),
  ...(worker ? {} : { output: "export" }),
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
    NEXT_PUBLIC_LOCAL_INBOX: local ? "1" : "0",
    NEXT_PUBLIC_STAGING: staging ? "1" : "0",
  },
  basePath,
  trailingSlash: true,
  devIndicators: false,
  poweredByHeader: false,
  images: { unoptimized: true },
};
