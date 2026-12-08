"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search } from "lucide-react";

import { getAdminOrders, updateOrderStatus } from "lib/admin";

type Order = {
  id: number;
  user: number | null;
  total_amount: string;
  status: string;
  email: string;
  delivery_method?: string;
  items: Array<{ id: number; quantity: number }>;
  created_at: string;
};

const STATUS_OPTIONS = ["pending", "paid", "shipped", "delivered", "cancelled"] as const;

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

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<Set<number>>(new Set());
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [ghsRate, setGhsRate] = useState<number | null>(null);

  const usdToGhs = (usd: string | number) => {
    if (!ghsRate) return "—";
    const n = Number(usd || 0);
    return `GH₵${(n * ghsRate).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  useEffect(() => {
    loadOrders();
    loadFx();
  }, []);

  async function loadFx() {
    try {
      const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010/api/";
      const res = await fetch(`${base}payments/fx-rates/`, { cache: "no-store" });
      if (res.ok) {
        const d = await res.json();
        if (d?.rates?.GHS) setGhsRate(Number(d.rates.GHS));
      }
    } catch {}
  }

  async function loadOrders() {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminOrders();
      setOrders(data);
    } catch (err: any) {
      setError(err.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  }

  async function handleStatusChange(orderId: number, status: string) {
    setSaving((prev) => new Set([...prev, orderId]));
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    try {
      await updateOrderStatus(orderId, status);
    } catch (err: any) {
      setError(err.message || "Failed to update order status");
      await loadOrders();
    } finally {
      setSaving((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return String(o.id).includes(q) || (o.email || "").toLowerCase().includes(q);
    });
  }, [orders, query, statusFilter]);

  const counts = useMemo(() => {
    const base = { all: orders.length, pending: 0, paid: 0, shipped: 0, delivered: 0, cancelled: 0 } as Record<string, number>;
    for (const o of orders) base[o.status] = (base[o.status] || 0) + 1;
    return base;
  }, [orders]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">Orders</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">Fulfillment</h1>
        </div>
        <button
          onClick={loadOrders}
          className="inline-flex items-center gap-2 self-start rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">
          {error}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {(["all", ...STATUS_OPTIONS] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1.5 text-sm capitalize transition-colors ${
                statusFilter === s
                  ? "bg-[#5C3A21] text-white dark:bg-[#F2D28B] dark:text-neutral-950"
                  : "bg-white text-neutral-600 ring-1 ring-neutral-200 hover:text-neutral-900 dark:bg-neutral-900 dark:text-neutral-400 dark:ring-neutral-800 dark:hover:text-neutral-100"
              }`}
            >
              {s} <span className={`ml-1 tabular-nums ${statusFilter === s ? "opacity-80" : "text-neutral-400"}`}>{counts[s] ?? 0}</span>
            </button>
          ))}
        </div>
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order or email"
            className="w-full rounded-xl border border-neutral-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-[#5C3A21]/20 dark:border-neutral-800 dark:bg-neutral-900 dark:focus:ring-[#F2D28B]/20"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead>
              <tr className="border-b border-neutral-200/80 text-xs uppercase tracking-[0.12em] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                <th className="px-5 py-3 font-medium">Order</th>
                <th className="px-5 py-3 font-medium">Customer</th>
                <th className="px-5 py-3 font-medium">Items</th>
                <th className="px-5 py-3 font-medium text-right">Total</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}><td colSpan={7} className="px-5 py-4"><div className="h-5 animate-pulse rounded bg-neutral-100 dark:bg-neutral-800" /></td></tr>
                ))
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-12 text-sm text-neutral-500 dark:text-neutral-400">No orders match.</td></tr>
              ) : (
                filtered.map((o) => {
                  const items = o.items.reduce((sum, i) => sum + Number(i.quantity || 0), 0);
                  return (
                    <tr key={o.id} className="text-sm hover:bg-neutral-50/70 dark:hover:bg-neutral-800/30">
                      <td className="px-5 py-4 font-medium text-neutral-900 dark:text-neutral-100">#{o.id}</td>
                      <td className="px-5 py-4">
                        <div className="text-neutral-800 dark:text-neutral-200">{o.email || "—"}</div>
                        {o.user != null ? <div className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Customer #{o.user}</div> : null}
                      </td>
                      <td className="px-5 py-4 text-neutral-600 dark:text-neutral-300">{({yango:"Yango",cargo:"Cargo",bolt:"Bolt",personal:"Personal delivery"} as Record<string,string>)[o.delivery_method || "personal"] || "Personal delivery"}</td>
                      <td className="px-5 py-4 tabular-nums text-neutral-600 dark:text-neutral-300">{items}</td>
                      <td className="px-5 py-4 text-right font-medium tabular-nums text-neutral-900 dark:text-neutral-100">{usdToGhs(o.total_amount)}</td>
                      <td className="px-5 py-4">
                        <select
                          value={o.status}
                          onChange={(e) => handleStatusChange(o.id, e.target.value)}
                          disabled={saving.has(o.id)}
                          className={`rounded-full border-0 px-3 py-1.5 text-xs font-medium capitalize outline-none ring-1 ring-inset ring-black/5 disabled:opacity-60 dark:ring-white/10 ${statusTone(o.status)}`}
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s} value={s} className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100">
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-4 text-neutral-500 dark:text-neutral-400">{new Date(o.created_at).toLocaleDateString()}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
