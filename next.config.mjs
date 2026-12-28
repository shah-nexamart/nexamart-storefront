const gateway = process.env.GATEWAY_URL || "http://127.0.0.1:4000";
export default {
  poweredByHeader: false,
  experimental: { cpus: 2 },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
  async rewrites() {
    // Seller portal (Laravel): seller center, Breeze auth screens, and
    // uploaded listing images. All are proxied through the gateway.
    return [
      "/api/:path*",
      "/storage/:path*",
      "/vendor/:path*",
      "/login",
      "/register",
      "/logout",
      "/profile",
    ].map((source) => ({ source, destination: gateway + source }));
  },
};
