import type { NextConfig } from "next";

const onPages = process.env.GITHUB_PAGES === "true";
const nextConfig: NextConfig = {
  output: "export",
  basePath: onPages ? "/axis-form-training" : "",
  env: { NEXT_PUBLIC_ASSET_BASE: onPages ? "/axis-form-training" : "" },
  images: { unoptimized: true },
  trailingSlash: true
};

export default nextConfig;
