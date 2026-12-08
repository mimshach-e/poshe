"use server";

import { TAGS } from "lib/constants";
import { addToCart, createCart, getCart, removeFromCart, updateCart } from "lib/api";
import { updateTag } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010/api/";

export async function addItem(prevState: any, selectedVariantId: string | undefined) {
  if (!selectedVariantId) {
    return "Error adding item to cart";
  }

  try {
    await addToCart([{ merchandiseId: selectedVariantId, quantity: 1 }]);
    updateTag(TAGS.cart);
  } catch (e) {
    return "Error adding item to cart";
  }
}

export async function removeItem(prevState: any, merchandiseId: string) {
  try {
    const cart = await getCart();

    if (!cart) {
      return "Error fetching cart";
    }

    const lineItem = cart.lines.find((line) => line.merchandise.id === merchandiseId);

    if (lineItem && lineItem.id) {
      await removeFromCart([lineItem.id]);
      updateTag(TAGS.cart);
    } else {
      return "Item not found in cart";
    }
  } catch (e) {
    return "Error removing item from cart";
  }
}

export async function updateItemQuantity(
  prevState: any,
  payload: {
    merchandiseId: string;
    quantity: number;
  },
) {
  const { merchandiseId, quantity } = payload;

  try {
    const cart = await getCart();

    if (!cart) {
      return "Error fetching cart";
    }

    const lineItem = cart.lines.find((line) => line.merchandise.id === merchandiseId);

    if (lineItem && lineItem.id) {
      if (quantity === 0) {
        await removeFromCart([lineItem.id]);
      } else {
        await updateCart([
          {
            id: lineItem.id,
            merchandiseId,
            quantity,
          },
        ]);
      }
    } else if (quantity > 0) {
      await addToCart([{ merchandiseId, quantity }]);
    }

    updateTag(TAGS.cart);
  } catch (e) {
    console.error(e);
    return "Error updating item quantity";
  }
}

export async function redirectToCheckout() {
  redirect("/checkout");
}

export async function createCartAndSetCookie() {
  const cart = await createCart();
  const cookieStore = await cookies();
  if (cart.id) {
    cookieStore.set("sessionId", cart.id, { path: "/", sameSite: "lax" });
  }
}

export type CheckoutState = { error?: string; paystackUrl?: string };

export async function createOrder(
  _prevState: CheckoutState | null,
  formData: FormData,
): Promise<CheckoutState> {
  const email = String(formData.get("email") || "").trim();
  const name = String(formData.get("name") || "").trim();
  const address1 = String(formData.get("address1") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const state = String(formData.get("state") || "").trim();
  const zip = String(formData.get("zip") || "").trim();
  const country = String(formData.get("country") || "").trim();
  const paymentMethod = String(formData.get("payment_method") || "stripe");
  const deliveryMethod = String(formData.get("delivery_method") || "personal");

  if (!email || !name || !address1 || !city || !zip) {
    return { error: "Please fill in all required fields." };
  }

  const cookieStore = await cookies();
  const sessionId = cookieStore.get("sessionId")?.value;

  try {
    const orderRes = await fetch(`${API_URL}orders/create/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(sessionId ? { "X-Session-Id": sessionId } : {}),
      },
      body: JSON.stringify({
        email,
        delivery_method: deliveryMethod,
        shipping_address: { name, address1, city, state, zip, country },
      }),
      cache: "no-store",
    });

    const order = await orderRes.json().catch(() => ({}));
    if (!orderRes.ok) {
      return { error: (order as any).error || "Could not create order." };
    }

    const orderId = (order as any).id;

    if (paymentMethod === "paystack") {
      const payRes = await fetch(`${API_URL}payments/paystack/initialize/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId, email }),
        cache: "no-store",
      });
      const pay = await payRes.json().catch(() => ({}));
      if (!payRes.ok || !(pay as any).authorization_url) {
        return { error: (pay as any).error || "Could not start Paystack payment." };
      }
      return { paystackUrl: (pay as any).authorization_url as string };
    }

    const payRes = await fetch(`${API_URL}payments/create-session/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order_id: orderId }),
      cache: "no-store",
    });
    const pay = await payRes.json().catch(() => ({}));
    if (!payRes.ok || !(pay as any).checkout_url) {
      return { error: (pay as any).error || "Could not start payment." };
    }
    redirect((pay as any).checkout_url as string);
  } catch (e: any) {
    if (e?.digest?.startsWith("NEXT_REDIRECT")) throw e;
    return { error: "Checkout failed. Please try again." };
  }
}
