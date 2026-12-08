import { TAGS } from "lib/constants";
import type { Cart, Collection, Menu, Page, Product } from "lib/api/types";
import { unstable_cacheLife as cacheLife, unstable_cacheTag as cacheTag, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010/api/";

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_URL}${path}`;
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
      });
      if (!res.ok) {
        throw new Error(`API ${res.status}: ${url}`);
      }
      if (res.status === 204) return undefined as T;
      return res.json() as Promise<T>;
    } catch (err) {
      lastErr = err;
      if (attempt < 2) await new Promise((r) => setTimeout(r, 150 * (attempt + 1)));
    }
  }
  throw lastErr;
}

function unwrapResults<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object" && Array.isArray((data as any).results)) {
    return (data as any).results as T[];
  }
  return [];
}

function money(amount: string | number): { amount: string; currencyCode: string } {
  return { amount: String(amount), currencyCode: "USD" };
}

type DjangoImage = {
  image_url?: string;
  url?: string;
  alt_text?: string;
  width?: number;
  height?: number;
  is_primary?: boolean;
};

type DjangoVariant = {
  id: number;
  title: string;
  size: string;
  color: string;
  available_for_sale: boolean;
  stock_quantity: number;
  price_adjustment: string;
  price: string;
  images: DjangoImage[];
};

type DjangoProduct = {
  id: number;
  name: string;
  slug: string;
  description: string;
  description_html?: string;
  category: string;
  base_price: string;
  tags: string;
  featured: boolean;
  created_at?: string;
  updated_at?: string;
  primary_image?: DjangoImage | null;
  variants?: DjangoVariant[];
};

function absoluteMediaUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) {
    try {
      return new URL(url, API_URL).toString();
    } catch {
      return url;
    }
  }
  return url;
}

function reshapeImage(img: DjangoImage | null | undefined, altFallback: string) {
  const url = absoluteMediaUrl(img?.image_url || img?.url || "");
  return {
    url,
    altText: img?.alt_text || altFallback,
    width: img?.width || 800,
    height: img?.height || 1000,
  };
}

function reshapeProduct(p: DjangoProduct): Product {
  const variants = (p.variants || []).map((v) => ({
    id: String(v.id),
    title: v.title,
    availableForSale: v.available_for_sale,
    selectedOptions: [
      { name: "Size", value: v.size },
      { name: "Color", value: v.color },
    ].filter((o) => o.value),
    price: money(v.price),
  }));

  const images: Product["images"] = [];
  for (const v of p.variants || []) {
    for (const img of v.images || []) {
      const url = img.image_url || img.url;
      if (url && !images.find((i) => i.url === url)) {
        images.push(reshapeImage(img, p.name));
      }
    }
  }
  if (images.length === 0 && p.primary_image) {
    images.push(reshapeImage(p.primary_image, p.name));
  }
  if (images.length === 0) {
    images.push({ url: "", altText: p.name, width: 800, height: 1000 });
  }

  const prices = variants.length
    ? variants.map((v) => parseFloat(v.price.amount))
    : [parseFloat(p.base_price)];
  const minPrice = Math.min(...prices).toFixed(2);
  const maxPrice = Math.max(...prices).toFixed(2);

  const optionMap = new Map<string, Set<string>>();
  for (const v of variants) {
    for (const opt of v.selectedOptions) {
      if (!optionMap.has(opt.name)) optionMap.set(opt.name, new Set());
      optionMap.get(opt.name)!.add(opt.value);
    }
  }
  const options = Array.from(optionMap.entries()).map(([name, values]) => ({
    id: name.toLowerCase(),
    name,
    values: Array.from(values),
  }));

  return {
    id: String(p.id),
    handle: p.slug,
    availableForSale: variants.length ? variants.some((v) => v.availableForSale) : true,
    title: p.name,
    description: p.description || "",
    descriptionHtml: p.description_html || p.description || "",
    options,
    priceRange: {
      minVariantPrice: money(minPrice),
      maxVariantPrice: money(maxPrice),
    },
    variants,
    featuredImage: images[0]!,
    images,
    seo: { title: p.name, description: (p.description || "").slice(0, 320) },
    tags: p.tags ? p.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    updatedAt: p.updated_at || p.created_at || new Date().toISOString(),
  };
}

type DjangoCartItem = {
  id: number;
  quantity: number;
  variant: {
    id: number;
    title: string;
    price: string;
    product: { id: number; name: string; slug: string };
    images: DjangoImage[];
  };
};

type DjangoCart = {
  id: number;
  items: DjangoCartItem[];
};

function reshapeCart(cart: DjangoCart): Cart {
  const lines: Cart["lines"] = (cart.items || []).map((item) => {
    const img = item.variant.images?.[0];
    const unit = parseFloat(item.variant.price);
    const lineTotal = (unit * item.quantity).toFixed(2);
    return {
      id: String(item.id),
      quantity: item.quantity,
      cost: { totalAmount: money(lineTotal) },
      merchandise: {
        id: String(item.variant.id),
        title: item.variant.title,
        selectedOptions: item.variant.title
          ? item.variant.title.split(" / ").map((part, i) => ({
              name: i === 0 ? "Size" : "Color",
              value: part,
            }))
          : [],
        product: {
          id: String(item.variant.product.id),
          handle: item.variant.product.slug,
          title: item.variant.product.name,
          featuredImage: reshapeImage(img, item.variant.product.name),
        },
      },
    };
  });

  const total = lines.reduce((sum, l) => sum + parseFloat(l.cost.totalAmount.amount), 0).toFixed(2);
  return {
    id: String(cart.id),
    checkoutUrl: "/checkout",
    cost: {
      subtotalAmount: money(total),
      totalAmount: money(total),
      totalTaxAmount: money("0.00"),
    },
    lines,
    totalQuantity: lines.reduce((sum, l) => sum + l.quantity, 0),
  };
}

async function getSessionId(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get("sessionId")?.value;
}

async function cartHeaders(): Promise<Record<string, string>> {
  const sessionId = await getSessionId();
  return sessionId ? { "X-Session-Id": sessionId } : {};
}

export async function createCart(): Promise<Cart> {
  const cart = await apiFetch<DjangoCart>("orders/cart/", { headers: await cartHeaders() });
  return reshapeCart(cart);
}

export async function addToCart(
  lines: { merchandiseId: string; quantity: number }[]
): Promise<Cart> {
  const line = lines[0];
  if (!line) return (await getCart()) || (await createCart());
  const cart = await apiFetch<DjangoCart>("orders/cart/add/", {
    method: "POST",
    headers: await cartHeaders(),
    body: JSON.stringify({ variant_id: Number(line.merchandiseId), quantity: line.quantity }),
  });
  return reshapeCart(cart);
}

export async function removeFromCart(lineIds: string[]): Promise<Cart> {
  const lineId = lineIds[0];
  if (!lineId) return (await getCart()) || (await createCart());
  const cart = await apiFetch<DjangoCart>(`orders/cart/remove/${lineId}/`, {
    method: "DELETE",
    headers: await cartHeaders(),
  });
  return reshapeCart(cart);
}

export async function updateCart(
  lines: { id: string; merchandiseId: string; quantity: number }[]
): Promise<Cart> {
  const line = lines[0];
  if (!line) return (await getCart()) || (await createCart());
  const cart = await apiFetch<DjangoCart>("orders/cart/update/", {
    method: "POST",
    headers: await cartHeaders(),
    body: JSON.stringify({ item_id: Number(line.id), quantity: line.quantity }),
  });
  return reshapeCart(cart);
}

export async function getCart(): Promise<Cart | undefined> {
  const sessionId = await getSessionId();
  if (!sessionId) return undefined;
  try {
    const cart = await apiFetch<DjangoCart>("orders/cart/", {
      headers: { "X-Session-Id": sessionId },
      cache: "no-store",
    });
    return reshapeCart(cart);
  } catch {
    return undefined;
  }
}

export async function getCollection(handle: string): Promise<Collection | undefined> {
  try {
    const cat = await apiFetch<{ name: string; slug: string; description?: string }>(`categories/${handle}/`);
    return {
      handle: cat.slug,
      title: cat.name,
      description: cat.description || "",
      seo: { title: cat.name, description: cat.description || "" },
      updatedAt: new Date().toISOString(),
      path: `/search/${cat.slug}`,
    };
  } catch {
    return undefined;
  }
}

export async function getCollectionProducts({
  collection,
  sortKey,
  reverse,
}: {
  collection: string;
  sortKey?: string;
  reverse?: boolean;
}): Promise<Product[]> {
  const params = new URLSearchParams();
  params.set("category", collection);
  if (sortKey === "PRICE") {
    params.set("ordering", reverse ? "-base_price" : "base_price");
  } else if (sortKey === "CREATED_AT") {
    params.set("ordering", reverse ? "-created_at" : "created_at");
  }
  try {
    const data = await apiFetch<unknown>(`products/?${params.toString()}`);
    return unwrapResults<DjangoProduct>(data).map(reshapeProduct);
  } catch {
    return [];
  }
}

export async function getCollections(): Promise<Collection[]> {
  try {
    const data = await apiFetch<unknown>("categories/");
    const cats = unwrapResults<{ name: string; slug: string; description?: string }>(data);
    const collections: Collection[] = [
      {
        handle: "",
        title: "All",
        description: "All products",
        seo: { title: "All", description: "All products" },
        path: "/search",
        updatedAt: new Date().toISOString(),
      },
    ];
    for (const cat of cats) {
      collections.push({
        handle: cat.slug,
        title: cat.name,
        description: cat.description || "",
        seo: { title: cat.name, description: cat.description || "" },
        path: `/search/${cat.slug}`,
        updatedAt: new Date().toISOString(),
      });
    }
    return collections;
  } catch {
    return [];
  }
}

export async function getMenu(_handle: string): Promise<Menu[]> {
  "use cache";
  cacheTag(TAGS.collections);
  cacheLife("days");
  try {
    const data = await apiFetch<unknown>("categories/");
    const cats = unwrapResults<{ name: string; slug: string }>(data);
    return [
      { title: "All", path: "/search" },
      ...cats.map((c) => ({ title: c.name, path: `/search/${c.slug}` })),
    ];
  } catch {
    return [{ title: "All", path: "/search" }];
  }
}

export async function getPage(handle: string): Promise<Page | undefined> {
  const pages = await getPages();
  return pages.find((p) => p.handle === handle);
}

export async function getPages(): Promise<Page[]> {
  return [
    {
      id: "about",
      title: "About",
      handle: "about",
      body: `<p>Poshe is a curated fashion storefront built for a clean, modern shopping experience.</p>`,
      bodySummary: "About Poshe.",
      seo: { title: "About", description: "About Poshe." },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "shipping-returns",
      title: "Shipping & Returns",
      handle: "shipping-returns",
      body: `<p>Orders over $100 ship free. Returns accepted within 14 days of delivery for unworn items.</p>`,
      bodySummary: "Shipping and returns information.",
      seo: { title: "Shipping & Returns", description: "Shipping and returns information." },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "privacy-policy",
      title: "Privacy Policy",
      handle: "privacy-policy",
      body: `<p>Poshe respects your privacy. We only collect information needed to process orders and improve your experience.</p>`,
      bodySummary: "Poshe privacy policy.",
      seo: { title: "Privacy Policy", description: "Poshe privacy policy." },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "terms-conditions",
      title: "Terms & Conditions",
      handle: "terms-conditions",
      body: `<p>By using Poshe, you agree to use this store lawfully and provide accurate order information.</p>`,
      bodySummary: "Poshe terms and conditions.",
      seo: { title: "Terms & Conditions", description: "Poshe terms and conditions." },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "frequently-asked-questions",
      title: "FAQ",
      handle: "frequently-asked-questions",
      body: `<p>Need help? Contact us and we’ll get back to you as soon as possible.</p>`,
      bodySummary: "Frequently asked questions.",
      seo: { title: "FAQ", description: "Frequently asked questions." },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];
}

export async function getProduct(handle: string): Promise<Product | undefined> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("days");
  try {
    const product = await apiFetch<DjangoProduct>(`products/${handle}/`);
    return reshapeProduct(product);
  } catch {
    return undefined;
  }
}

export async function getProductRecommendations(_productId: string): Promise<Product[]> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("days");
  try {
    const data = await apiFetch<unknown>("products/?featured=true");
    return unwrapResults<DjangoProduct>(data).slice(0, 4).map(reshapeProduct);
  } catch {
    return [];
  }
}

export async function getProducts({
  query,
  sortKey,
  reverse,
}: {
  query?: string;
  sortKey?: string;
  reverse?: boolean;
}): Promise<Product[]> {
  "use cache";
  cacheTag(TAGS.products);
  cacheLife("days");
  const params = new URLSearchParams();
  if (query) params.set("search", query);
  if (sortKey === "PRICE") {
    params.set("ordering", reverse ? "-base_price" : "base_price");
  } else if (sortKey === "CREATED_AT") {
    params.set("ordering", reverse ? "-created_at" : "created_at");
  } else if (sortKey === "BEST_SELLING") {
    params.set("featured", "true");
  }
  try {
    const data = await apiFetch<unknown>(`products/?${params.toString()}`);
    return unwrapResults<DjangoProduct>(data).map(reshapeProduct);
  } catch {
    return [];
  }
}

export async function revalidate(req: NextRequest): Promise<NextResponse> {
  const secret = req.nextUrl.searchParams.get("secret");
  const tag = req.nextUrl.searchParams.get("tag");
  if (secret !== process.env.REVALIDATION_SECRET) {
    return NextResponse.json({ status: 401, message: "Invalid secret" }, { status: 401 });
  }
  if (!tag) {
    return NextResponse.json({ status: 400, message: "Missing tag" }, { status: 400 });
  }
  updateTag(tag);
  return NextResponse.json({ status: 200, revalidated: true, now: Date.now() });
}
