"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { useAdmin } from "components/admin/admin-provider";
import { SmokeLogin } from "components/ui/smoke-login";

export default function LoginPage() {
  const [error, setError] = useState("");
  const { doLogin } = useAdmin();
  const router = useRouter();

  return (
    <SmokeLogin
      brand="Poshe"
      brandNode={
        <Link href="/" aria-label="Poshe home" className="inline-flex items-center">
          <Image
            src="/poshe-logo-light-mode.png"
            alt="Poshe"
            width={120}
            height={40}
            className="h-9 w-auto dark:hidden [[data-theme=dark]_&]:hidden [[data-theme=light]_&]:block"
            priority
          />
          <Image
            src="/poshe-logo-dark-modes.png"
            alt="Poshe"
            width={120}
            height={40}
            className="hidden h-9 w-auto dark:block [[data-theme=dark]_&]:block [[data-theme=light]_&]:hidden"
            priority
          />
        </Link>
      }
      title="Admin sign in"
      subtitle="Use your staff account to manage the store."
      heroTitle="Everything behind the brand."
      heroSubtitle="Manage products, orders, and the details that keep Poshe moving."
      identifierLabel="Username"
      identifierPlaceholder="poshe_admin"
      identifierType="text"
      identifierName="username"
      identifierAutoComplete="username"
      submitLabel="Sign in"
      showProviders={false}
      showSignUp={false}
      forgotPasswordHref=""
      error={error}
      defaultTheme="dark"
      footer={
        <span>
          <Link href="/" className="underline-offset-4 hover:underline">Back to store</Link>
        </span>
      }
      onSubmit={async ({ identifier, password }) => {
        setError("");
        try {
          await doLogin(identifier, password);
          router.replace("/admin/dashboard");
          router.refresh();
        } catch (err: any) {
          const message = err?.message || "Login failed";
          setError(message);
          throw err;
        }
      }}
    />
  );
}
