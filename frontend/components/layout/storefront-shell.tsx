"use client";

import { usePathname } from "next/navigation";

export default function StorefrontShell({
  navbar,
  footerChrome,
  children,
}: {
  navbar: React.ReactNode;
  footerChrome: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      {navbar}
      <main>
        {children}
        {footerChrome}
      </main>
    </>
  );
}
