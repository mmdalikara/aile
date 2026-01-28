import axios from 'axios';

// Netlify'da: Site ayarları > Environment variables > VITE_API_URL = backend URL (örn. https://azim-api.onrender.com)
// Boş veya yoksa /api kullanılır (localhost proxy veya Netlify redirect ile)
const API = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '') || '/api';

export const getPublicNote = async () => {
  const res = await axios.get(`${API}/public/note`);
  return res.data;
};

export const getFee = async () => {
  const res = await axios.get(`${API}/public/fee`);
  return res.data;
};

export const getCapacity = async () => {
  const res = await axios.get(`${API}/public/capacity`);
  return res.data;
};

export const createReservation = async (data) => {
  const res = await axios.post(`${API}/reservations/`, data, { validateStatus: () => true });
  if (res.status >= 200 && res.status < 300) return res.data;
  const msg = res.data?.detail || res.data?.message || `HTTP ${res.status}`;
  const err = new Error(Array.isArray(msg) ? msg.join(', ') : msg);
  err.response = res;
  throw err;
};

export const adminAPI = (getHeaders) => ({
  getSettings: async () => {
    const res = await axios.get(`${API}/admin/settings`, getHeaders());
    return res.data;
  },
  updateSettings: async (body) => {
    const res = await axios.put(`${API}/admin/settings`, body, getHeaders());
    return res.data;
  },
  getCapacity: async () => {
    const res = await axios.get(`${API}/admin/capacity`, getHeaders());
    return res.data;
  },
  updateCapacity: async (category, max_capacity) => {
    const res = await axios.put(`${API}/admin/capacity`, { category, max_capacity }, getHeaders());
    return res.data;
  },
  getReservations: async () => {
    const res = await axios.get(`${API}/admin/reservations`, getHeaders());
    return res.data;
  },
  approveReservation: async (id) => {
    const res = await axios.put(`${API}/admin/reservations/${id}/approve`, {}, getHeaders());
    return res.data;
  },
  rejectReservation: async (id) => {
    const res = await axios.put(`${API}/admin/reservations/${id}/reject`, {}, getHeaders());
    return res.data;
  },
  setReservationNote: async (id, note) => {
    const res = await axios.put(`${API}/admin/reservations/${id}/note`, { note }, getHeaders());
    return res.data;
  },
  exportReservationsExcel: async () => {
    const res = await axios.get(`${API}/admin/reservations/export`, { ...getHeaders(), responseType: 'blob' });
    const url = window.URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rezervasyonlar.xlsx';
    a.click();
    window.URL.revokeObjectURL(url);
  }
});
