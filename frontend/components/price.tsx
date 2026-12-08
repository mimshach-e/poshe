"use client";

import clsx from "clsx";
import { useCurrency } from "components/currency/currency-context";

const Price = ({
  amount,
  className,
  currencyCode = "USD",
  currencyCodeClassName,
}: {
  amount: string;
  className?: string;
  currencyCode: string;
  currencyCodeClassName?: string;
} & React.ComponentProps<"p">) => {
  const { currencyCode: localCurrency, rate } = useCurrency();
  const base = parseFloat(amount);
  const converted = currencyCode === "USD" ? base * rate : base;
  const displayCurrency = currencyCode === "USD" ? localCurrency : currencyCode;

  return (
    <p suppressHydrationWarning={true} className={className}>
      {new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: displayCurrency,
        currencyDisplay: "narrowSymbol",
      }).format(converted)}
    </p>
  );
};

export default Price;
