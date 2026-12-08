"use client";

import { useEffect, useState } from "react";
import { Edit3, Plus, Trash2 } from "lucide-react";

import { createCategory, deleteCategory, getAdminCategories, updateCategory } from "lib/admin";

type Category = { id: number; name: string; slug: string };

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<{ slug: string; data: Partial<Category> } | null>(null);
  const [form, setForm] = useState<Partial<Category>>({});
  const [error, setError] = useState("");

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    setLoading(true);
    try {
      setCategories(await getAdminCategories());
    } catch (err: any) {
      setError(err.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editing) await updateCategory(editing.slug, form as any);
      else await createCategory(form as any);
      setEditing(null);
      setForm({});
      await loadCategories();
    } catch (err: any) {
      setError(err.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(slug: string) {
    if (!window.confirm("Delete this category?")) return;
    try {
      await deleteCategory(slug);
      await loadCategories();
    } catch (err: any) {
      setError(err.message || "Failed to delete category");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">Catalog</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">Categories</h1>
          <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">Organize products into storefront collections.</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setForm({});
            setError("");
          }}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[#5C3A21] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4A2E1A] dark:bg-[#F2D28B] dark:text-neutral-950 dark:hover:bg-[#E8C96A]"
        >
          <Plus className="h-4 w-4" /> Add category
        </button>
      </div>

      {error ? <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400">{error}</div> : null}

      <div className="rounded-2xl border border-neutral-200/80 bg-white p-5 shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{editing ? "Edit category" : "New category"}</h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">Slug is used in URLs.</p>
        </div>
        <form onSubmit={handleSave} className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">Name</span>
            <input
              value={form.name || ""}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#5C3A21]/20 dark:border-neutral-800 dark:bg-neutral-950 dark:focus:ring-[#F2D28B]/20"
              placeholder="Hoodies"
              required
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-neutral-700 dark:text-neutral-300">Slug</span>
            <input
              value={form.slug || ""}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[#5C3A21]/20 dark:border-neutral-800 dark:bg-neutral-950 dark:focus:ring-[#F2D28B]/20"
              placeholder="hoodies"
              required
            />
          </label>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="rounded-xl bg-[#5C3A21] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4A2E1A] disabled:opacity-60 dark:bg-[#F2D28B] dark:text-neutral-950 dark:hover:bg-[#E8C96A]">
              {saving ? "Saving..." : editing ? "Update" : "Create"}
            </button>
            {editing ? (
              <button type="button" onClick={() => { setEditing(null); setForm({}); }} className="rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-700 hover:bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                Cancel
              </button>
            ) : null}
          </div>
        </form>
      </div>

      <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-neutral-200/80 text-xs uppercase tracking-[0.12em] text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
              <th className="px-5 py-3 font-medium">Category</th>
              <th className="px-5 py-3 font-medium">Slug</th>
              <th className="px-5 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}><td colSpan={3} className="px-5 py-4"><div className="h-5 animate-pulse rounded bg-neutral-100 dark:bg-neutral-800" /></td></tr>
              ))
            ) : categories.length === 0 ? (
              <tr><td colSpan={3} className="px-5 py-10 text-sm text-neutral-500 dark:text-neutral-400">No categories yet.</td></tr>
            ) : (
              categories.map((c) => (
                <tr key={c.id} className="text-sm hover:bg-neutral-50/70 dark:hover:bg-neutral-800/30">
                  <td className="px-5 py-4 font-medium text-neutral-900 dark:text-neutral-100">{c.name}</td>
                  <td className="px-5 py-4 text-neutral-500 dark:text-neutral-400">{c.slug}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => { setEditing({ slug: c.slug, data: { ...c } }); setForm({ ...c }); }} className="rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100" title="Edit">
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button onClick={() => handleDelete(c.slug)} className="rounded-lg p-2 text-neutral-500 hover:bg-red-50 hover:text-red-600 dark:text-neutral-400 dark:hover:bg-red-950/30 dark:hover:text-red-400" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
