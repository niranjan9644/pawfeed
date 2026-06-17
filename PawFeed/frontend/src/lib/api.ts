import axios from "axios";

// Standard base URL for our FastAPI backend
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true, // Crucial for sending httpOnly cookies
  headers: {
    "Content-Type": "application/json",
  },
});

// Response interceptor to handle unauthenticated errors globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // If we get an unauthorized error and we are not on the login flow, we can trigger auth logic
      if (typeof window !== "undefined" && !window.location.pathname.includes("/auth")) {
        // Optional redirect or trigger store logout
      }
    }
    return Promise.reject(error);
  }
);

export default api;
export { API_URL };
