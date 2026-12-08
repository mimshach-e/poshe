"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";

import Price from "components/price";
import { createOrder, type CheckoutState } from "components/cart/actions";
import { useCart } from "components/cart/cart-context";
import LoadingDots from "components/loading-dots";

const DELIVERY_OPTIONS = [
  { value: "yango", label: "Yango", description: "Fast city delivery" },
  { value: "cargo", label: "Cargo", description: "Bulk or scheduled cargo delivery" },
  { value: "bolt", label: "Bolt", description: "On-demand courier delivery" },
  { value: "personal", label: "Personal delivery", description: "Hand delivery / pickup arrangement" },
] as const;

export default function CheckoutForm() {
  const { cart } = useCart();
  const router = useRouter();
  const [state, formAction, pending] = useActionState<CheckoutState | null, FormData>(createOrder, null);
  const [paymentMethod, setPaymentMethod] = useState<"paystack" | "stripe">("paystack");
  const [deliveryMethod, setDeliveryMethod] = useState<string>("personal");

  useEffect(() => {
    if (state?.paystackUrl) window.location.href = state.paystackUrl;
  }, [state?.paystackUrl]);

  const lines = cart?.lines || [];
  const total = cart?.cost?.totalAmount;

  if (!cart || lines.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-white p-10 text-center dark:border-neutral-800 dark:bg-neutral-950">
        <p className="text-lg font-medium text-neutral-900 dark:text-neutral-100">Your cart is empty</p>
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Add items before checking out.</p>
        <Link href="/search" className="mt-5 inline-flex rounded-full bg-[#5C3A21] px-5 py-2.5 text-sm font-medium text-white dark:bg-[#F2D28B] dark:text-neutral-900">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
      <form action={formAction} className="space-y-6">
        <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">Contact</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-sm text-neutral-700 dark:text-neutral-300">Email <span className="text-red-500">*</span></span>
              <input name="email" type="email" required className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-[#5C3A21] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-[#F2D28B]" />
            </label>
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-sm text-neutral-700 dark:text-neutral-300">Full name <span className="text-red-500">*</span></span>
              <input name="name" required className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-[#5C3A21] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-[#F2D28B]" />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">Delivery</h2>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">Choose how you want your order delivered.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {DELIVERY_OPTIONS.map((opt) => (
              <label key={opt.value} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors ${deliveryMethod === opt.value ? "border-[#5C3A21] bg-[#5C3A21]/[0.03] dark:border-[#F2D28B] dark:bg-[#F2D28B]/[0.05]" : "border-neutral-200 hover:border-neutral-300 dark:border-neutral-700 dark:hover:border-neutral-600"}`}>
                <input type="radio" name="delivery_method" value={opt.value} checked={deliveryMethod === opt.value} onChange={() => setDeliveryMethod(opt.value)} className="mt-1 accent-[#5C3A21] dark:accent-[#F2D28B]" />
                <span>
                  <span className="block text-sm font-medium text-neutral-900 dark:text-neutral-100">{opt.label}</span>
                  <span className="block text-xs text-neutral-500 dark:text-neutral-400">{opt.description}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">Shipping address</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className="mb-1.5 block text-sm text-neutral-700 dark:text-neutral-300">Address <span className="text-red-500">*</span></span>
              <input name="address1" required className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-[#5C3A21] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-[#F2D28B]" />
            </label>
            <label>
              <span className="mb-1.5 block text-sm text-neutral-700 dark:text-neutral-300">City <span className="text-red-500">*</span></span>
              <input name="city" required className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-[#5C3A21] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-[#F2D28B]" />
            </label>
            <label>
              <span className="mb-1.5 block text-sm text-neutral-700 dark:text-neutral-300">State / Region</span>
              <input name="state" className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-[#5C3A21] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-[#F2D28B]" />
            </label>
            <label>
              <span className="mb-1.5 block text-sm text-neutral-700 dark:text-neutral-300">Postal code <span className="text-red-500">*</span></span>
              <input name="zip" required className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-[#5C3A21] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-[#F2D28B]" />
            </label>
            <label>
              <span className="mb-1.5 block text-sm text-neutral-700 dark:text-neutral-300">Country</span>
              <input name="country" defaultValue="Ghana" className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 outline-none focus:border-[#5C3A21] dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:focus:border-[#F2D28B]" />
            </label>
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">Payment</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 ${paymentMethod === "paystack" ? "border-[#5C3A21] bg-[#5C3A21]/[0.03] dark:border-[#F2D28B] dark:bg-[#F2D28B]/[0.05]" : "border-neutral-200 dark:border-neutral-700"}`}>
              <input type="radio" name="payment_method" value="paystack" checked={paymentMethod === "paystack"} onChange={() => setPaymentMethod("paystack")} className="mt-1 accent-[#5C3A21] dark:accent-[#F2D28B]" />
              <span>
                <span className="block text-sm font-medium text-neutral-900 dark:text-neutral-100">Paystack</span>
                <span className="block text-xs text-neutral-500 dark:text-neutral-400">Pay in GHS (converted at checkout)</span>
              </span>
            </label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 ${paymentMethod === "stripe" ? "border-[#5C3A21] bg-[#5C3A21]/[0.03] dark:border-[#F2D28B] dark:bg-[#F2D28B]/[0.05]" : "border-neutral-200 dark:border-neutral-700"}`}>
              <input type="radio" name="payment_method" value="stripe" checked={paymentMethod === "stripe"} onChange={() => setPaymentMethod("stripe")} className="mt-1 accent-[#5C3A21] dark:accent-[#F2D28B]" />
              <span>
                <span className="block text-sm font-medium text-neutral-900 dark:text-neutral-100">Card (Stripe)</span>
                <span className="block text-xs text-neutral-500 dark:text-neutral-400">International card payment</span>
              </span>
            </label>
          </div>
        </section>

        {state?.error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">{state.error}</p> : null}

        <div className="flex items-center gap-4">
          <button type="submit" disabled={pending} className="inline-flex min-w-[180px] items-center justify-center rounded-full bg-[#5C3A21] px-6 py-3 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60 dark:bg-[#F2D28B] dark:text-neutral-900">
            {pending ? <LoadingDots className="bg-white dark:bg-neutral-900" /> : "Place order"}
          </button>
          <button type="button" onClick={() => router.back()} className="text-sm text-neutral-600 underline-offset-4 hover:underline dark:text-neutral-400">Back</button>
        </div>
      </form>

      <aside className="h-fit rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6 lg:sticky lg:top-24">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">Order summary</h2>
        <ul className="mt-4 divide-y divide-neutral-200 dark:divide-neutral-800">
          {lines.map((item) => (
            <li key={item.id || item.merchandise.id} className="flex gap-3 py-3">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-neutral-200 bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900">
                {item.merchandise.product.featuredImage?.url ? (
                  <Image src={item.merchandise.product.featuredImage.url} alt={item.merchandise.product.featuredImage.altText || item.merchandise.product.title} fill className="object-cover" sizes="64px" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-neutral-900 dark:text-neutral-100">{item.merchandise.product.title}</p>
                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{item.merchandise.title !== "Default Title" ? item.merchandise.title : "Standard"} · Qty {item.quantity}</p>
              </div>
              <Price className="text-sm text-neutral-900 dark:text-neutral-100" amount={item.cost.totalAmount.amount} currencyCode={item.cost.totalAmount.currencyCode} />
            </li>
          ))}
        </ul>
        <div className="mt-4 space-y-2 border-t border-neutral-200 pt-4 text-sm dark:border-neutral-800">
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400"><span>Shipping</span><span>Calculated by order rules</span></div>
          <div className="flex items-center justify-between text-neutral-500 dark:text-neutral-400"><span>Taxes</span><span>Included in total</span></div>
          <div className="flex items-center justify-between pt-2 text-base font-semibold text-neutral-900 dark:text-neutral-100">
            <span>Total</span>
            {total ? <Price amount={total.amount} currencyCode={total.currencyCode} /> : <span>—</span>}
          </div>
        </div>
      </aside>
    </div>
  );
}
