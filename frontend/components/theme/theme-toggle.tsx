"use client";

import {
  SunIcon,
  MoonIcon,
  ComputerDesktopIcon,
} from "@heroicons/react/24/outline";
import { useTheme } from "./theme-provider";

const ICON_SIZE = "h-5 w-5";

function DarkIcon() {
  return <MoonIcon className={ICON_SIZE} />;
}

function LightIcon() {
  return <SunIcon className={ICON_SIZE} />;
}

function SystemIcon() {
  return <ComputerDesktopIcon className={ICON_SIZE} />;
}

type Theme = "light" | "dark" | "system";

const LABELS: Record<
  Theme,
  { next: Theme; icon: React.ReactNode; label: string }
> = {
  dark: { next: "light", icon: <DarkIcon />, label: "Dark mode" },
  light: { next: "system", icon: <LightIcon />, label: "Light mode" },
  system: { next: "dark", icon: <SystemIcon />, label: "System mode" },
};

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  const cycle = () => {
    setTheme(LABELS[theme].next);
  };

  const current = LABELS[theme];

  return (
    <button
      onClick={cycle}
      aria-label={current.label}
      title={current.label}
      className="rounded-full p-2 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-black dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
    >
      {current.icon}
    </button>
  );
}
