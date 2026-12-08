"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, Clock, Package, ShoppingBag, Wallet } from "lucide-react";

import { getStats } from "lib/admin";

type RecentOrder = {
  id: number;
  email: string;
  total_amount: string;
  status: string;
  created_at: string;
  items: Array<{ id: number }>;
};

type LowStockVariant = {
  id: number;
  product_name: string;
  product_slug: string;
  size: string;
  color: string;
  stock_quantity: number;
};

type Stats = {
  total_orders: number;
  total_sales: number | string;
  total_products: number;
  low_stock_items: number;
  pending_orders: number;
  recent_orders?: RecentOrder[];
  low_stock_variants?: LowStockVariant[];
};

const emptyStats: Stats = {
  total_orders: 0,
  total_sales: 0,
  total_products: 0,
  low_stock_items: 0,
  pending_orders: 0,
  recent_orders: [],
  low_stock_variants: [],
};

function formatGhs(usd: number | string, rate: number | null) {
  if (rate == null) return "—";
  return `GH₵${(Number(usd || 0) * rate).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function statusTone(status: string) {
  switch (status) {
    case "paid":
      return "bg-[#5C3A21]/8 text-[#5C3A21] dark:bg-[#F2D28B]/10 dark:text-[#F2D28B]";
    case "pending":
      return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
    case "shipped":
      return "bg-sky-500/10 text-sky-700 dark:text-sky-400";
    case "delivered":
      return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
    case "cancelled":
      return "bg-red-500/10 text-red-700 dark:text-red-400";
    default:
      return "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400";
  }
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>(emptyStats);
  const [ghsRate, setGhsRate] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010/api/";
        const [statsRes, fxRes] = await Promise.allSettled([
          getStats(),
          fetch(`${base}payments/fx-rates/`, { cache: "no-store" }),
        ]);
        if (!active) return;
        if (statsRes.status === "fulfilled") setStats({ ...emptyStats, ...statsRes.value });
        else setError("Could not load dashboard data.");
        if (fxRes.status === "fulfilled" && fxRes.value.ok) {
          const fx = await fxRes.value.json();
          if (fx?.rates?.GHS) setGhsRate(Number(fx.rates.GHS));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    { label: "Total sales", value: formatGhs(stats.total_sales, ghsRate), icon: Wallet, note: "GHS" },
    { label: "Orders", value: String(stats.total_orders), icon: ShoppingBag, note: "all time" },
    { label: "Pending", value: String(stats.pending_orders), icon: Clock, note: "needs action" },
    { label: "Low stock", value: String(stats.low_stock_items), icon: AlertTriangle, note: "5 or less" },
    { label: "Products", value: String(stats.total_products), icon: Package, note: "catalog" },
  ];

  const recentOrders = stats.recent_orders || [];
  const lowStock = stats.low_stock_variants || [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">Overview</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">Store today</h1>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-neutral-500 dark:text-neutral-400">{card.label}</p>
                <div className="rounded-lg bg-neutral-100 p-2 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-4 text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
                {loading ? <span className="inline-block h-8 w-20 animate-pulse rounded bg-neutral-100 dark:bg-neutral-800" /> : card.value}
              </p>
              <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">{card.note}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <section className="rounded-2xl border border-neutral-200/80 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-center justify-between gap-4 border-b border-neutral-200/80 px-5 py-4 dark:border-neutral-800">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Recent orders</h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Latest checkout activity</p>
            </div>
            <Link href="/admin/orders" className="inline-flex items-center gap-1 text-sm text-[#5C3A21] hover:underline dark:text-[#F2D28B]">
              All orders <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-neutral-200/80 text-xs uppercase tracking-[0.12em] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {loading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      <td className="px-5 py-4" colSpan={4}><div className="h-5 animate-pulse rounded bg-neutral-100 dark:bg-neutral-800" /></td>
                    </tr>
                  ))
                ) : recentOrders.length === 0 ? (
                  <tr>
                    <td className="px-5 py-10 text-sm text-neutral-500 dark:text-neutral-400" colSpan={4}>No orders yet.</td>
                  </tr>
                ) : (
                  recentOrders.map((o) => (
                    <tr key={o.id} className="text-sm">
                      <td className="px-5 py-4">
                        <div className="font-medium text-neutral-900 dark:text-neutral-100">#{o.id}</div>
                        <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{new Date(o.created_at).toLocaleDateString()}</div>
                      </td>
                      <td className="px-5 py-4 text-neutral-600 dark:text-neutral-300">{o.email || "—"}</td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium capitalize ${statusTone(o.status)}`}>{o.status}</span>
                      </td>
                      <td className="px-5 py-4 text-right font-medium tabular-nums text-neutral-900 dark:text-neutral-100">{formatGhs(o.total_amount, ghsRate)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200/80 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-center justify-between gap-4 border-b border-neutral-200/80 px-5 py-4 dark:border-neutral-800">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Low stock</h2>
              <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Variants at 5 or below</p>
            </div>
            <Link href="/admin/products" className="inline-flex items-center gap-1 text-sm text-[#5C3A21] hover:underline dark:text-[#F2D28B]">
              Products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="px-5 py-4"><div className="h-5 animate-pulse rounded bg-neutral-100 dark:bg-neutral-800" /></div>
              ))
            ) : lowStock.length === 0 ? (
              <div className="px-5 py-10 text-sm text-neutral-500 dark:text-neutral-400">No low-stock variants.</div>
            ) : (
              lowStock.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">{v.product_name}</p>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{[v.size, v.color].filter(Boolean).join(" / ") || "Variant"}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${v.stock_quantity <= 1 ? "bg-red-500/10 text-red-700 dark:text-red-400" : "bg-amber-500/10 text-amber-700 dark:text-amber-400"}`}>
                      {v.stock_quantity} left
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
