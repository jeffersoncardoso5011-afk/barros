const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

async function req(path: string, options: RequestInit = {}) {
  const res = await fetch(`${BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  if (!res.ok) {
    let detail = 'Erro na requisição';
    try {
      const j = await res.json();
      detail = j.detail || detail;
    } catch {}
    throw new Error(detail);
  }
  return res.json();
}

export const api = {
  // auth
  signup: (d: { name: string; phone: string; address: string }) =>
    req('/auth/signup', { method: 'POST', body: JSON.stringify(d) }),
  loginPhone: (phone: string) =>
    req('/auth/login-phone', { method: 'POST', body: JSON.stringify({ phone }) }),
  adminLogin: (password: string) =>
    req('/admin/login', { method: 'POST', body: JSON.stringify({ password }) }),

  // categories
  listCategories: () => req('/categories'),
  createCategory: (d: any) => req('/categories', { method: 'POST', body: JSON.stringify(d) }),
  updateCategory: (id: string, d: any) =>
    req(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
  deleteCategory: (id: string) => req(`/categories/${id}`, { method: 'DELETE' }),

  // products
  listProducts: (params?: { category_id?: string; q?: string }) => {
    const qs = new URLSearchParams();
    if (params?.category_id) qs.set('category_id', params.category_id);
    if (params?.q) qs.set('q', params.q);
    const s = qs.toString();
    return req(`/products${s ? '?' + s : ''}`);
  },
  getProduct: (id: string) => req(`/products/${id}`),
  createProduct: (d: any) => req('/products', { method: 'POST', body: JSON.stringify(d) }),
  updateProduct: (id: string, d: any) =>
    req(`/products/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
  deleteProduct: (id: string) => req(`/products/${id}`, { method: 'DELETE' }),

  // banners
  listBanners: () => req('/banners'),
  createBanner: (d: any) => req('/banners', { method: 'POST', body: JSON.stringify(d) }),
  deleteBanner: (id: string) => req(`/banners/${id}`, { method: 'DELETE' }),

  // orders
  createOrder: (d: any) => req('/orders', { method: 'POST', body: JSON.stringify(d) }),
  listOrders: (user_id?: string) =>
    req(`/orders${user_id ? `?user_id=${user_id}` : ''}`),
  getOrder: (id: string) => req(`/orders/${id}`),
  updateOrderStatus: (id: string, status: string) =>
    req(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // users / stats
  listUsers: () => req('/users'),
  adminStats: () => req('/admin/stats'),
};
