import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,

  timeout: 65000,

  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem(
        "legalease_token"
      );

    if (token) {
      config.headers =
        config.headers || {};

      config.headers.Authorization =
        `Bearer ${token}`;
    }

    return config;
  },
  (error) =>
    Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,

  (error) => {
    if (error.response?.status === 401) {
      console.warn(
        "LegalEase API authentication error."
      );
    }

    return Promise.reject(error);
  }
);

export default api;