const API = {
  async request(path, options = {}) {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(path, { ...options, headers });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error((data && data.error) || res.statusText);
    return data;
  },

  auth: {
    register: (body) => API.request('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
    login: (body) => API.request('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  },

  products: {
    list: () => API.request('/api/products'),
    get: (id) => API.request(`/api/products/${id}`),
    seed: () => API.request('/api/products/seed', { method: 'POST' }),
  },

  orders: {
    list: () => API.request('/api/orders'),
    get: (id) => API.request(`/api/orders/${id}`),
    create: (body) => API.request('/api/orders', { method: 'POST', body: JSON.stringify(body) }),
  },

  users: {
    getProfile: () => API.request('/api/users/profile'),
    upsert: (body) => API.request('/api/users/profile', { method: 'PUT', body: JSON.stringify(body) }),
    delete: () => API.request('/api/users/profile', { method: 'DELETE' }),
  },
};
