import type { NextConfig } from "next";

const backendUrl = process.env.BACKEND_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  output: "standalone",
  agentRules: false,
  // 개발용 표시가 왼쪽 메뉴의 로그아웃을 가린다. 오류는 꺼도 보인다.
  devIndicators: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // 등록한 HTML이 iframe 안에서 관리자 화면을 열지 못하게 한다.
  async headers() {
    const headers = [{ key: "X-Frame-Options", value: "DENY" }];
    return [
      { source: "/admin/:path*", headers },
      { source: "/login", headers },
    ];
  },
  // 브라우저는 이 앱의 /api만 호출하고, 요청은 NestJS로 전달한다.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
};

export default nextConfig;
