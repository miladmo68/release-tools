import type { NextConfig } from "next";

const onPages = process.env.GITHUB_PAGES === "true";
const nextConfig: NextConfig = {
  output: "export",
  basePath: onPages ? "/fieldnote-pet-care" : "",
  env: { NEXT_PUBLIC_ASSET_BASE: onPages ? "/fieldnote-pet-care" : "" },
  images: { unoptimized: true },
  trailingSlash: true
};

export default nextConfig;
