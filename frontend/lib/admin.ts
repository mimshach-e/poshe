const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8010/api/";

const TOKEN_KEY = "poshe_admin_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
}

export function removeToken() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

export async function adminFetch(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (res.status === 401) {
    removeToken();
    if (typeof window !== "undefined") {
      window.location.href = "/admin/login";
    }
  }

  return res;
}

export async function login(username: string, password: string) {
  const res = await fetch(`${API_URL}auth/login/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || err.error || "Login failed");
  }
  const data = await res.json();
  setToken(data.access);
  return data;
}

export function logout() {
  removeToken();
}

export async function getStats() {
  const res = await adminFetch("orders/admin/stats/");
  if (!res.ok) throw new Error("Failed to fetch stats");
  return res.json();
}

export async function getAdminProducts() {
  const res = await adminFetch("admin/products/");
  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json();
}

export async function createProduct(data: any) {
  const res = await adminFetch("admin/products/", {
    method: "POST",
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.detail || JSON.stringify(err) || "Failed to create product",
    );
  }
  return res.json();
}

export async function updateProduct(slug: string, data: any) {
  const res = await adminFetch(`admin/products/${slug}/`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.detail || JSON.stringify(err) || "Failed to update product",
    );
  }
  return res.json();
}

export async function deleteProduct(slug: string) {
  const res = await adminFetch(`admin/products/${slug}/`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete product");
}

export async function getAdminCategories() {
  const res = await adminFetch("admin/categories/");
  if (!res.ok) throw new Error("Failed to fetch categories");
  return res.json();
}

export async function createCategory(data: any) {
  const res = await adminFetch("admin/categories/", {
    method: "POST",
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.detail || JSON.stringify(err) || "Failed to create category",
    );
  }
  return res.json();
}

export async function updateCategory(slug: string, data: any) {
  const res = await adminFetch(`admin/categories/${slug}/`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.detail || JSON.stringify(err) || "Failed to update category",
    );
  }
  return res.json();
}

export async function deleteCategory(slug: string) {
  const res = await adminFetch(`admin/categories/${slug}/`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Failed to delete category");
}

export async function getAdminOrders() {
  const res = await adminFetch("orders/admin/");
  if (!res.ok) throw new Error("Failed to fetch orders");
  return res.json();
}

export async function updateOrderStatus(orderId: number, status: string) {
  const res = await adminFetch(`orders/admin/${orderId}/`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.detail || JSON.stringify(err) || "Failed to update order",
    );
  }
  return res.json();
}

export async function uploadProductImage(
  slug: string,
  file: File,
): Promise<{ url: string; image_url: string; alt_text: string }> {
  const formData = new FormData();
  formData.append("image", file);
  const res = await fetch(`${API_URL}admin/products/${slug}/upload-image/`, {
    method: "POST",
    headers: {
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
    },
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err.detail || JSON.stringify(err) || "Failed to upload image",
    );
  }
  return res.json();
}
