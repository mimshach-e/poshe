"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

type CurrencyContextValue = {
  currencyCode: string;
  rate: number;
  ready: boolean;
};

const CurrencyContext = createContext<CurrencyContextValue>({
  currencyCode: "USD",
  rate: 1,
  ready: false,
});

const REGION_TO_CURRENCY: Record<string, string> = {
  GH: "GHS",
  NG: "NGN",
  KE: "KES",
  ZA: "ZAR",
  GB: "GBP",
  UK: "GBP",
  US: "USD",
  CA: "CAD",
  AU: "AUD",
  EU: "EUR",
  DE: "EUR",
  FR: "EUR",
  ES: "EUR",
  IT: "EUR",
  NL: "EUR",
  IE: "EUR",
  PT: "EUR",
  CI: "XOF",
  SN: "XOF",
  CM: "XAF",
  TZ: "TZS",
  UG: "UGX",
  RW: "RWF",
  ET: "ETB",
  EG: "EGP",
  MA: "MAD",
  IN: "INR",
  AE: "AED",
  SA: "SAR",
  JP: "JPY",
  CN: "CNY",
};

function currencyFromLocale(locale: string | undefined): string {
  if (!locale) return "USD";
  const parts = locale.replace("_", "-").split("-");
  const region = (parts[1] || parts[0] || "").toUpperCase();
  return REGION_TO_CURRENCY[region] || "USD";
}

async function detectCurrency(): Promise<string> {
  try {
    const r = await fetch("https://ipapi.co/currency/", { cache: "no-store" });
    if (r.ok) {
      const c = (await r.text()).trim().toUpperCase();
      if (/^[A-Z]{3}$/.test(c)) return c;
    }
  } catch {}
  return currencyFromLocale(navigator.language || Intl.DateTimeFormat().resolvedOptions().locale);
}

const CACHE_KEY = "poshe_fx_usd";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

type RatesCache = { base: string; rates: Record<string, number>; ts: number };

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010/api/";

async function getRates(): Promise<Record<string, number>> {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as RatesCache;
      if (parsed?.ts && Date.now() - parsed.ts < CACHE_TTL_MS && parsed.rates) {
        return parsed.rates;
      }
    }
  } catch {}

  let rates: Record<string, number> = {};
  try {
    const res = await fetch(`${API_URL}payments/fx-rates/`, { cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { rates?: Record<string, number> };
      rates = data.rates || {};
    }
  } catch {}

  if (!Object.keys(rates).length) {
    const res = await fetch("https://open.er-api.com/v6/latest/USD");
    if (!res.ok) throw new Error("rate fetch failed");
    const data = (await res.json()) as { rates?: Record<string, number> };
    rates = data.rates || {};
  }

  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ base: "USD", rates, ts: Date.now() } satisfies RatesCache),
    );
  } catch {}
  return rates;
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currencyCode, setCurrencyCode] = useState("USD");
  const [rate, setRate] = useState(1);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const target = await detectCurrency();
      if (cancelled) return;
      setCurrencyCode(target);
      if (target === "USD") {
        setRate(1);
        setReady(true);
        return;
      }
      try {
        const rates = await getRates();
        if (cancelled) return;
        const r = rates[target];
        if (typeof r === "number" && r > 0) {
          setRate(r);
        } else {
          setCurrencyCode("USD");
          setRate(1);
        }
      } catch {
        if (cancelled) return;
        setCurrencyCode("USD");
        setRate(1);
      }
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(() => ({ currencyCode, rate, ready }), [currencyCode, rate, ready]);
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
