"use client";

import { FunnelIcon } from "@heroicons/react/24/outline";
import { sorting } from "lib/constants";
import { createUrl } from "lib/utils";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export default function SortFilterButton() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, []);

  if (!pathname.startsWith("/search")) return null;

  const activeSlug = searchParams.get("sort");
  const active = sorting.find((item) => item.slug === activeSlug) || sorting[0];
  const q = searchParams.get("q");

  return (
    <div className="relative flex-none" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-black hover:border-neutral-400 dark:border-neutral-800 dark:bg-transparent dark:text-white"
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <FunnelIcon className="h-4 w-4" />
        <span className="hidden lg:inline">Sort</span>
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-40 mt-2 w-48 rounded-md border border-neutral-200 bg-white p-2 shadow-md dark:border-neutral-700 dark:bg-black">
          <p className="px-2 py-1 text-xs text-neutral-500 dark:text-neutral-400">
            Sort by
          </p>
          <ul>
            {sorting.map((item) => {
              const href = createUrl(
                pathname,
                new URLSearchParams({
                  ...(q && { q }),
                  ...(item.slug && item.slug.length && { sort: item.slug }),
                }),
              );
              const isActive = active?.slug === item.slug;
              return (
                <li key={item.title}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    className={`block rounded-sm px-2 py-1.5 text-sm hover:bg-neutral-100 dark:hover:bg-neutral-900 ${
                      isActive ? "font-medium text-black dark:text-white" : "text-neutral-600 dark:text-neutral-400"
                    }`}
                  >
                    {item.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
