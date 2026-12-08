"use client";

import { useEffect, useState } from "react";
import {
  getAdminProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  getAdminCategories,
  uploadProductImage,
} from "lib/admin";
import { Plus, Trash2, Edit3, Upload } from "lucide-react";

type Variant = {
  id?: number;
  size: string;
  color: string;
  stock_quantity: number | string;
  available_for_sale: boolean;
  price_adjustment: string;
  sku: string;
};

type Product = {
  id: number;
  name: string;
  slug: string;
  description: string;
  description_html: string;
  category: string;
  base_price: string;
  tags: string;
  featured: boolean;
  image_url?: string;
  variants: Variant[];
};

type Category = { id: number; name: string; slug: string };

const emptyVariant = (): Variant => ({
  size: "",
  color: "",
  stock_quantity: 0,
  available_for_sale: true,
  price_adjustment: "0.00",
  sku: "",
});

const emptyForm = (): Partial<Product> & { variants: Variant[] } => ({
  name: "",
  slug: "",
  description: "",
  category: "",
  base_price: "",
  tags: "",
  featured: false,
  variants: [emptyVariant()],
});

function normalizeVariants(variants: Variant[] | undefined): Variant[] {
  if (!variants || variants.length === 0) return [emptyVariant()];
  return variants.map((v) => ({
    id: v.id,
    size: v.size || "",
    color: v.color || "",
    stock_quantity: v.stock_quantity ?? 0,
    available_for_sale: v.available_for_sale ?? true,
    price_adjustment: v.price_adjustment ?? "0.00",
    sku: v.sku || "",
  }));
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<{ slug: string; progress: number } | null>(null);
  const [editing, setEditing] = useState<{ slug: string } | null>(null);
  const [form, setForm] = useState<Partial<Product> & { variants: Variant[] }>(emptyForm());
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [ghsRate, setGhsRate] = useState<number>(0);

  const usdToGhs = (usd: string | number) => {
    const n = Number(usd || 0);
    return (n * (ghsRate || 1)).toFixed(2);
  };
  const ghsToUsd = (ghs: string | number) => {
    const n = Number(ghs || 0);
    return (ghsRate ? n / ghsRate : n).toFixed(2);
  };

  useEffect(() => {
    loadProducts();
    loadCategories();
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

  async function loadProducts() {
    setLoading(true);
    try {
      setProducts(await getAdminProducts());
    } catch (err: any) {
      setError(err.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  }

  async function loadCategories() {
    setCategoriesLoading(true);
    try {
      setCategories(await getAdminCategories());
    } catch (err: any) {
      setError(err.message || "Failed to load categories");
    } finally {
      setCategoriesLoading(false);
    }
  }

  function setVariant(i: number, patch: Partial<Variant>) {
    setForm((f) => {
      const variants = [...f.variants];
      variants[i] = { ...variants[i], ...patch } as Variant;
      return { ...f, variants };
    });
  }

  function addVariant() {
    setForm((f) => ({ ...f, variants: [...f.variants, emptyVariant()] }));
  }

  function removeVariant(i: number) {
    setForm((f) => {
      const variants = f.variants.filter((_, idx) => idx !== i);
      return { ...f, variants: variants.length ? variants : [emptyVariant()] };
    });
  }

  function buildPayload() {
    const variants = form.variants
      .filter((v) => v.size.trim() || v.color.trim() || v.sku.trim())
      .map((v, i) => ({
        ...(v.id ? { id: v.id } : {}),
        size: v.size.trim(),
        color: v.color.trim(),
        sku: v.sku.trim(),
        stock_quantity: Number(v.stock_quantity || 0),
        available_for_sale: !!v.available_for_sale,
        price_adjustment: ghsToUsd(v.price_adjustment || "0.00"),
        sort_order: i,
        title: [v.size.trim(), v.color.trim()].filter(Boolean).join(" / "),
      }));
    return { ...form, base_price: ghsToUsd(form.base_price || "0"), variants };
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = buildPayload();
      if (payload.variants.length === 0) {
        throw new Error("Add at least one variant (size/color) so the product can be purchased.");
      }
      if (editing) {
        await updateProduct(editing.slug, payload as any);
      } else {
        await createProduct(payload as any);
      }
      setEditing(null);
      setForm(emptyForm());
      setImageFile(null);
      setImagePreview(null);
      await loadProducts();
    } catch (err: any) {
      setError(err.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  }

  async function handleImageUpload() {
    if (!editing || !imageFile) return;
    setUploading({ slug: editing.slug, progress: 0 });
    setError("");
    try {
      const result = await uploadProductImage(editing.slug, imageFile);
      setImagePreview(result.image_url);
      setImageFile(null);
      await loadProducts();
    } catch (err: any) {
      setError(err.message || "Failed to upload image");
    } finally {
      setUploading(null);
    }
  }

  async function handleDelete(slug: string) {
    if (!window.confirm("Delete this product?")) return;
    try {
      await deleteProduct(slug);
      await loadProducts();
    } catch (err: any) {
      setError(err.message || "Failed to delete product");
    }
  }

  function startEdit(product: Product) {
    setEditing({ slug: product.slug });
    setForm({
      ...product,
      base_price: usdToGhs(product.base_price),
      variants: normalizeVariants(product.variants).map((v) => ({
        ...v,
        price_adjustment: usdToGhs(v.price_adjustment || "0.00"),
      })),
    });
    setImagePreview((product as any).image_url || null);
    setImageFile(null);
    setError("");
  }

  function cancelEdit() {
    setEditing(null);
    setForm(emptyForm());
    setImageFile(null);
    setImagePreview(null);
    setError("");
  }

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select a valid image file");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  if (loading) return <div className="py-10 text-center">Loading...</div>;

  const input =
    "w-full px-3 py-2 rounded border bg-neutral-50 text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-[#5C3A21] dark:focus:ring-[#F2D28B] focus:border-transparent dark:border-neutral-700 dark:bg-neutral-700 dark:text-neutral-100 dark:placeholder-neutral-500";
  const label = "block mb-1 text-sm font-medium text-neutral-700 dark:text-neutral-300";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">Inventory</h1>
          <p className="mt-1 text-neutral-500 dark:text-neutral-400">Manage your products and stock levels</p>
        </div>
        <button
          onClick={cancelEdit}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#5C3A21] text-white dark:bg-[#F2D28B] dark:text-neutral-900 text-sm font-semibold hover:bg-[#4A2E1A] dark:hover:bg-[#E8C96A] transition-colors"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {error && <div className="p-3 rounded bg-red-500/10 border border-red-500/30 text-red-400 text-sm">{error}</div>}

      <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <h2 className="mb-4 text-lg font-semibold text-neutral-900 dark:text-neutral-100">
          {editing ? "Edit Product" : "Add New Product"}
        </h2>
        <form onSubmit={handleSave} className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label className={label}>Product Name</label>
            <input name="name" value={form.name || ""} onChange={(e) => setForm({ ...form, name: e.target.value })} className={input} placeholder="e.g. Oversized Logo Hoodie" required />
          </div>
          <div className="lg:col-span-1">
            <label className={label}>Slug</label>
            <input name="slug" value={form.slug || ""} onChange={(e) => setForm({ ...form, slug: e.target.value })} className={input} placeholder="oversized-logo-hoodie" />
          </div>
          <div className="lg:col-span-1">
            <label className={label}>Category</label>
            <select name="category" value={form.category || ""} onChange={(e) => setForm({ ...form, category: e.target.value })} className={input} required>
              <option value="">Select a category</option>
              {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
            </select>
            {categoriesLoading && <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Loading categories...</p>}
          </div>
          <div className="lg:col-span-1">
            <label className={label}>Base Price (GH₵)</label>
            <input name="base_price" type="number" step="0.01" value={form.base_price ?? ""} onChange={(e) => setForm({ ...form, base_price: e.target.value })} className={input} placeholder="0.00" required />
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Entered in Ghana cedis (GH₵).</p>
          </div>
          <div>
            <label className={label}>Tags (comma-separated)</label>
            <input name="tags" value={form.tags || ""} onChange={(e) => setForm({ ...form, tags: e.target.value })} className={input} placeholder="bestseller, new" />
          </div>
          <div>
            <label className={label}>Featured</label>
            <select name="featured" value={form.featured ? "true" : "false"} onChange={(e) => setForm({ ...form, featured: e.target.value === "true" })} className={input}>
              <option value="false">No</option>
              <option value="true">Yes</option>
            </select>
          </div>
          <div className="lg:col-span-4">
            <label className={label}>Description</label>
            <textarea name="description" value={form.description || ""} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className={input} placeholder="Product description..." />
          </div>

          <div className="lg:col-span-4 rounded-lg border border-neutral-200 dark:border-neutral-700 p-4">
            <div className="mb-3 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">Variants (size / color)</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">Each variant is a purchasable option shown on the product page. Price +/- is in GH₵ (added to base price).</p>
              </div>
              <button type="button" onClick={addVariant} className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 dark:border-neutral-700 px-3 py-2 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700">
                <Plus className="h-4 w-4" /> Add variant
              </button>
            </div>
            <div className="space-y-3">
              {form.variants.map((v, i) => (
                <div key={v.id ?? `new-${i}`} className="grid gap-3 md:grid-cols-6 items-end rounded-lg bg-neutral-50 dark:bg-neutral-900/40 p-3">
                  <div>
                    <label className={label}>Size</label>
                    <input value={v.size} onChange={(e) => setVariant(i, { size: e.target.value })} className={input} placeholder="S / M / 42" />
                  </div>
                  <div>
                    <label className={label}>Color</label>
                    <input value={v.color} onChange={(e) => setVariant(i, { color: e.target.value })} className={input} placeholder="Black" />
                  </div>
                  <div>
                    <label className={label}>Stock</label>
                    <input type="number" min="0" value={v.stock_quantity} onChange={(e) => setVariant(i, { stock_quantity: e.target.value })} className={input} />
                  </div>
                  <div>
                    <label className={label}>Price +/- (GH₵)</label>
                    <input type="number" step="0.01" value={v.price_adjustment} onChange={(e) => setVariant(i, { price_adjustment: e.target.value })} className={input} placeholder="0.00" />
                  </div>
                  <div>
                    <label className={label}>Available</label>
                    <select value={v.available_for_sale ? "true" : "false"} onChange={(e) => setVariant(i, { available_for_sale: e.target.value === "true" })} className={input}>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button type="button" onClick={() => removeVariant(i)} className="w-full rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30">
                      Remove
                    </button>
                  </div>
                  <div className="md:col-span-6">
                    <label className={label}>SKU (optional)</label>
                    <input value={v.sku} onChange={(e) => setVariant(i, { sku: e.target.value })} className={input} placeholder="POSHE-HOODIE-BLK-M" />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2">
            <label className={label}>Product Image</label>
            <div className="space-y-3">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="block w-full text-sm text-neutral-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-neutral-100 file:text-neutral-700 hover:file:bg-neutral-200 dark:file:bg-neutral-700 dark:file:text-neutral-200 dark:hover:file:bg-neutral-600 cursor-pointer"
              />
              {imagePreview && (
                <div className="relative inline-block">
                  <img src={imagePreview} alt="Preview" className="h-32 w-32 object-cover rounded-lg border border-neutral-200 dark:border-neutral-700" />
                  {imageFile && (
                    <button type="button" onClick={() => { setImageFile(null); setImagePreview(null); }} className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors" aria-label="Remove image">
                      <span className="h-4 w-4 block leading-4">×</span>
                    </button>
                  )}
                </div>
              )}
              {editing && imagePreview && !imageFile && (
                <button type="button" onClick={handleImageUpload} disabled={uploading?.slug === editing.slug} className="w-full py-2 px-4 rounded-lg border border-[#5C3A21] dark:border-[#F2D28B] bg-[#5C3A21]/10 text-[#5C3A21] text-sm font-semibold hover:bg-[#5C3A21] hover:text-white transition-colors dark:bg-[#F2D28B]/10 dark:text-[#F2D28B] dark:hover:bg-[#F2D28B] dark:hover:text-neutral-900">
                  {uploading?.slug === editing.slug ? <span className="flex items-center gap-2"><Upload className="h-4 w-4 animate-spin" />Uploading...</span> : <span className="flex items-center gap-2"><Upload className="h-4 w-4" />Upload Image</span>}
                </button>
              )}
              {!editing && <p className="text-xs text-neutral-500 dark:text-neutral-400">Create the product first, then upload an image.</p>}
            </div>
          </div>

          <div className="flex gap-2 items-end">
            <button type="submit" disabled={saving} className="flex-1 py-3 rounded-lg bg-[#5C3A21] text-white dark:bg-[#F2D28B] dark:text-neutral-900 text-sm font-semibold hover:bg-[#4A2E1A] dark:hover:bg-[#E8C96A] disabled:opacity-60 transition-colors">
              {saving ? "Saving..." : editing ? "Update" : "Create"}
            </button>
            {editing && (
              <button type="button" onClick={cancelEdit} className="px-4 py-3 rounded-lg border border-neutral-200 bg-neutral-50 text-neutral-700 text-sm font-semibold hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-700 transition-colors">
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-neutral-200/80 text-xs uppercase tracking-[0.12em] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
              <th className="px-5 py-3 font-medium">Product</th>
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Price</th>
              <th className="px-5 py-3 font-medium">Image</th>
              <th className="px-5 py-3 font-medium">Variants</th>
              <th className="px-5 py-3 font-medium">Featured</th>
              <th className="px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
            {products.length === 0 ? (
              <tr><td colSpan={7} className="px-5 py-10 text-sm text-neutral-500 dark:text-neutral-400">No products yet.</td></tr>
            ) : products.map((p) => (
              <tr key={p.id} className="text-sm hover:bg-neutral-50/70 dark:hover:bg-neutral-800/30">
                <td className="px-5 py-4">
                  <div className="font-medium text-neutral-900 dark:text-neutral-100">{p.name}</div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400">{p.slug}</div>
                </td>
                <td className="px-5 py-4 text-neutral-700 dark:text-neutral-300">{p.category}</td>
                <td className="px-5 py-4 text-neutral-700 dark:text-neutral-300">GH₵{usdToGhs(p.base_price)}</td>
                <td className="px-5 py-4">
                  {p.image_url ? <img src={p.image_url} alt={p.name} className="h-8 w-8 object-cover rounded border border-neutral-200 dark:border-neutral-700" /> : <span className="text-xs text-neutral-500 dark:text-neutral-400">—</span>}
                </td>
                <td className="px-5 py-4">
                  <div className="flex flex-wrap gap-1">
                    {p.variants.map((v, i) => (
                      <span key={v.id ?? i} className="px-2 py-1 rounded text-xs border border-neutral-300 bg-neutral-100 text-neutral-700 dark:border-neutral-600 dark:bg-neutral-700 dark:text-neutral-200">
                        {(v.size || "-")}/{(v.color || "-")} ({v.stock_quantity})
                      </span>
                    ))}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${p.featured ? "bg-green-500/10 text-green-600 dark:bg-green-500/20 dark:text-green-400" : "bg-neutral-100 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-400"}`}>
                    {p.featured ? "Yes" : "No"}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <div className="flex items-center gap-2">
                    <button onClick={() => startEdit(p)} className="p-2 text-neutral-500 hover:text-[#5C3A21] dark:text-neutral-400 dark:hover:text-[#F2D28B] transition-colors" title="Edit">
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button onClick={() => handleDelete(p.slug)} className="p-2 text-neutral-500 hover:text-red-600 dark:text-neutral-400 dark:hover:text-red-400 transition-colors" title="Delete">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
