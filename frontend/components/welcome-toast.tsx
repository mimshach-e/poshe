"use client";

import { useEffect } from "react";
import { toast } from "sonner";

export function WelcomeToast() {
  useEffect(() => {
    if (window.innerHeight < 650) return;
    if (!document.cookie.includes("poshe-welcome-toast=2")) {
      toast("Welcome to Poshe", {
        id: "poshe-welcome-toast",
        duration: Infinity,
        onDismiss: () => {
          document.cookie = "poshe-welcome-toast=2; max-age=31536000; path=/";
        },
        description: (
          <>
            A curated fashion storefront powered by Next.js and Django.{" "}
            <a
              href="https://github.com/mimshach-e/poshe"
              className="text-[#5C3A21] dark:text-[#F2D28B] hover:underline"
              target="_blank"
            >
              View the source
            </a>
            .
          </>
        ),
      });
    }
  }, []);

  return null;
}
