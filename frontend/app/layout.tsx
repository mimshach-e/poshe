import { CartProvider } from "components/cart/cart-context";
import { CurrencyProvider } from "components/currency/currency-context";
import { Navbar } from "components/layout/navbar";
import { ThemeProvider } from "components/theme/theme-provider";
import { WelcomeToast } from "components/welcome-toast";
import { GeistSans } from "geist/font/sans";
import { getCart } from "lib/api";
import { cookies } from "next/headers";
import { baseUrl } from "lib/utils";
import { ReactNode, Suspense } from "react";
import { Toaster } from "sonner";
import "./globals.css";
import StorefrontShell from "components/layout/storefront-shell";

const SITE_NAME = process.env.SITE_NAME || "Poshé";

export const metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: "Poshé — modern fashion and lifestyle essentials, curated for everyday confidence.",
  robots: {
    follow: true,
    index: true,
  },
};

async function CartRoot({ children }: { children: ReactNode }) {
  // Access cookies in a request-scoped server component so prerendering
  // doesn't fail for static pages that never read cart data.
  await cookies();
  const cart = getCart();
  return (
    <CartProvider cartPromise={cart}>
      <StorefrontShell
        navbar={<Navbar />}
        footerChrome={<><Toaster closeButton /><WelcomeToast /></>}
      >
        {children}
      </StorefrontShell>
    </CartProvider>
  );
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en" className={GeistSans.variable} suppressHydrationWarning>
      <body className="bg-neutral-50 text-black selection:bg-teal-300 dark:bg-neutral-900 dark:text-white dark:selection:bg-pink-500 dark:selection:text-white">
        <ThemeProvider>
          <CurrencyProvider>
            <Suspense fallback={<div className="min-h-screen bg-neutral-50 dark:bg-neutral-900" />}>
              <CartRoot>{children}</CartRoot>
            </Suspense>
          </CurrencyProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
