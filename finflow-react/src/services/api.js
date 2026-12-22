import axios from "axios";

export const BASE_URL =
  process.env.REACT_APP_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor - add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    // Silently handle 401/403 during initial page load
    if (
      !error.config._retry &&
      (error.response?.status === 401 || error.response?.status === 403)
    ) {
      error.config._retry = true;

      if (process.env.NODE_ENV === "development") {
        console.log("Auth check failed (expected on page load)");
      }
    } else {
      console.error(
        "API Error:",
        error.response?.data?.message || error.message
      );
    }

    return Promise.reject(error);
  }
);

// ========== AUTH API ==========
export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  logout: () => api.post("/auth/logout"),
  getMe: () => api.get("/auth/me"),
  updateProfile: (data) => api.put("/auth/profile", data),
  uploadProfilePicture: (formData) => {
    return axios.post(`${BASE_URL}/auth/profile/picture`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
  },
};

// ========== TRANSACTIONS API ==========
export const transactionsAPI = {
  getAll: (params) => api.get("/transactions", { params }),
  getById: (id) => api.get(`/transactions/${id}`),
  getStats: () => api.get("/transactions/stats"),
  create: (formData) => {
    return axios.post(`${BASE_URL}/transactions`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
  },
  update: (id, data) => api.put(`/transactions/${id}`, data),
  delete: (id) => api.delete(`/transactions/${id}`),
};

// ========== BUDGETS API ==========
export const budgetsAPI = {
  getAll: () => api.get("/budgets"),
  getById: (id) => api.get(`/budgets/${id}`),
  create: (data) => api.post("/budgets", data),
  update: (id, data) => api.put(`/budgets/${id}`, data),
  delete: (id) => api.delete(`/budgets/${id}`),
};

// ========== CHATBOT API ==========
export const chatbotAPI = {
  sendMessage: (data) => api.post("/chatbot", data),
  getInsights: (data) => api.post("/chatbot/insights", data),
  getAccessStatus: () => api.get("/chatbot/status"),
  requestAccess: () => api.post("/chatbot/request"),
};

// ========== ADMIN API ==========
export const adminAPI = {
  // User Management
  getUsers: () => api.get("/admin/users"),
  getUser: (id) => api.get(`/admin/users/${id}`),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),

  // System Stats
  getStats: () => api.get("/admin/stats"),

  // Transaction Management
  getAllTransactions: () => api.get("/admin/transactions"),
  deleteAnyTransaction: (id) => api.delete(`/admin/transactions/${id}`),

  // Budget Management
  getAllBudgets: () => api.get("/admin/budgets"),
  deleteAnyBudget: (id) => api.delete(`/admin/budgets/${id}`),

  // Access Control
  getPendingRequests: () => api.get("/access/chatbot/pending"),
  approveAccess: (userId) => api.put(`/access/chatbot/approve/${userId}`),
  denyAccess: (userId, reason) =>
    api.put(`/access/chatbot/deny/${userId}`, { reason }),
  revokeAccess: (userId) => api.put(`/access/chatbot/revoke/${userId}`),

  // User Restriction
  toggleRestriction: (userId) => api.put(`/admin/users/${userId}/restriction`),
  deleteUserCompletely: (userId) =>
    api.delete(`/admin/users/${userId}/complete`),
};

export default api;
