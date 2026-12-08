import clsx from "clsx";
import Image from "next/image";

export default function LogoSquare({ size }: { size?: "sm" | undefined }) {
  const px = size === "sm" ? 126 : 144;
  const imgClass = clsx("object-contain", {
    "h-[108px] w-[108px]": !size,
    "h-[99px] w-[99px]": size === "sm",
  });

  return (
    <div
      className={clsx(
        "flex flex-none items-center justify-center overflow-hidden rounded-xl",
        {
          "h-[120px] w-[120px]": !size,
          "h-[117px] w-[117px]": size === "sm",
        },
      )}
    >
      <Image
        src="/poshe-logo-light-mode.png"
        alt="Poshe logo"
        width={px}
        height={px}
        className={clsx(imgClass, "dark:hidden")}
        priority={!size}
      />
      <Image
        src="/poshe-logo-dark-modes.png"
        alt="Poshe logo"
        width={px}
        height={px}
        className={clsx(imgClass, "hidden dark:block")}
        priority={!size}
      />
    </div>
  );
}
