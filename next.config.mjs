const gateway = process.env.GATEWAY_URL || "http://127.0.0.1:4000";
export default {
  poweredByHeader: false,
  experimental: { cpus: 2 },
  async rewrites() {
    return ["/api/:path*", "/storage/:path*", "/vendor/:path*"].map(
      (source) => ({ source, destination: gateway + source }),
    );
  },
};
