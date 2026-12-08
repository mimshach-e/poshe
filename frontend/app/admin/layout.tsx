"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { getToken } from "lib/admin";
import { AdminProvider } from "components/admin/admin-provider";
import AdminLayout from "components/admin/admin-layout";

export default function AdminRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  const isLoginPage = pathname === "/admin/login";
  const token = getToken();

  useEffect(() => {
    setMounted(true);
    if (!token && !isLoginPage) {
      router.replace("/admin/login");
    }
  }, [token, isLoginPage, router]);

  if (!mounted) return null;

  if (!token && !isLoginPage) return null;

  return (
    <AdminProvider>
      {isLoginPage ? children : <AdminLayout>{children}</AdminLayout>}
    </AdminProvider>
  );
}
