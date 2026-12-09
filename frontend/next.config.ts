function isLocalApi(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "[::1]";
  } catch {
    return false;
  }
}

const localApi = isLocalApi(process.env.NEXT_PUBLIC_API_URL);

const config = {
  experimental: {
    cacheComponents: true,
    inlineCss: true,
  },
  images: {
    dangerouslyAllowLocalIP: localApi,
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 14400,
    qualities: [75, 90],
    remotePatterns: [
      {
        protocol: "https" as const,
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
      {
        protocol: "https" as const,
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https" as const,
        hostname: "*.r2.dev",
        pathname: "/**",
      },
      {
        protocol: "https" as const,
        hostname: "media.posheonline.com",
        pathname: "/**",
      },
      ...(localApi
        ? [
            {
              protocol: "http" as const,
              hostname: "localhost",
              port: "8010",
              pathname: "/media/**",
            },
            {
              protocol: "http" as const,
              hostname: "127.0.0.1",
              port: "8010",
              pathname: "/media/**",
            },
          ]
        : []),
    ],
  },
};

export default config;
