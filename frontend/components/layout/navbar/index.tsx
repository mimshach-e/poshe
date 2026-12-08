import CartModal from "components/cart/modal";
import LogoSquare from "components/logo-square";
import { ThemeToggle } from "components/theme/theme-toggle";
import SortFilterButton from "components/layout/search/filter/sort-button";
import { getMenu } from "lib/api";
import { Menu } from "lib/api/types";
import Link from "next/link";
import { Suspense } from "react";
import MobileMenu from "./mobile-menu";
import Search, { SearchSkeleton } from "./search";

export async function Navbar() {
  const menu = await getMenu("header-menu");

  return (
    <header className="relative border-b border-neutral-200 dark:border-neutral-800">
      <nav className="flex items-center gap-4 p-4 lg:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="block flex-none md:hidden">
            <Suspense fallback={null}>
              <MobileMenu menu={menu} />
            </Suspense>
          </div>
          <Link href="/" prefetch={true} className="flex items-center">
            <LogoSquare />
          </Link>
        </div>
        <div className="hidden min-w-0 flex-1 items-center gap-5 md:flex">
          {menu.length ? (
            <ul className="flex min-w-0 flex-1 items-center gap-5 overflow-x-auto text-sm">
              {menu.map((item: Menu) => (
                <li key={item.title} className="flex-none">
                  <Link
                    href={item.path}
                    prefetch={true}
                    className="text-neutral-500 underline-offset-4 hover:text-black hover:underline dark:text-neutral-400 dark:hover:text-neutral-300"
                  >
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex w-full max-w-sm flex-none items-center gap-2">
            <Suspense fallback={<SearchSkeleton />}>
              <Search />
            </Suspense>
            <Suspense fallback={null}>
              <SortFilterButton />
            </Suspense>
          </div>
        </div>
        <div className="ml-auto flex flex-none items-center justify-end gap-2 md:ml-0">
          <Suspense fallback={null}>
            <ThemeToggle />
          </Suspense>
          <div className="md:hidden">
            <Suspense fallback={null}>
              <SortFilterButton />
            </Suspense>
          </div>
          <Suspense fallback={null}>
            <CartModal />
          </Suspense>
        </div>
      </nav>
    </header>
  );
}
