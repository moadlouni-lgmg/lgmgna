const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
if (basePath && !/^\/[a-zA-Z0-9_-]+$/.test(basePath))
  throw new Error("Use a single repository name, e.g. /lgmgna");
export default {
  output: "export",
  basePath,
  trailingSlash: true,
  devIndicators: false,
  poweredByHeader: false,
  images: { unoptimized: true },
};
