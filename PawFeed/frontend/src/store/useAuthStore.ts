import { create } from "zustand";
import api from "@/lib/api";

interface UserProfile {
  id: number;
  email: string;
  full_name: string | null;
}

interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  checkAuth: () => Promise<void>;
  login: (credentials: any) => Promise<boolean>;
  register: (userData: any) => Promise<boolean>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ success: boolean; hint?: string }>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  loading: true, // Start in loading state during initial session check
  error: null,

  clearError: () => set({ error: null }),

  checkAuth: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get("/auth/me");
      set({ user: response.data, isAuthenticated: true, loading: false });
    } catch (err: any) {
      // Not authenticated, clean state
      set({ user: null, isAuthenticated: false, loading: false });
    }
  },

  login: async (credentials) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/auth/login", credentials);
      const { user } = response.data;
      set({ user, isAuthenticated: true, loading: false });
      return true;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || "Invalid email or password.";
      set({ error: errorMsg, isAuthenticated: false, loading: false });
      return false;
    }
  },

  register: async (userData) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/auth/register", userData);
      const user = response.data;
      set({ user: { id: user.id, email: user.email, full_name: user.full_name }, isAuthenticated: true, loading: false });
      return true;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || "Email already exists or invalid data.";
      set({ error: errorMsg, isAuthenticated: false, loading: false });
      return false;
    }
  },

  logout: async () => {
    set({ loading: true });
    try {
      await api.post("/auth/logout");
    } catch (err) {
      console.error("Logout request failed, clearing local state anyway.", err);
    }
    set({ user: null, isAuthenticated: false, loading: false });
    // Reset page storage if needed
  },

  forgotPassword: async (email) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/auth/forgot-password", { email });
      set({ loading: false });
      return { success: true, hint: response.data.password_hint };
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || "Email not found.";
      set({ error: errorMsg, loading: false });
      return { success: false };
    }
  },
}));
