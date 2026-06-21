import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Recharts 依赖部分 ESM 包，宽松化处理避免构建告警
  reactStrictMode: true,
};

export default nextConfig;
