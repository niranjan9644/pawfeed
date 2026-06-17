"use client";

import React, { useEffect, useState } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { usePetStore } from "@/store/usePetStore";
import LandingPage from "@/components/LandingPage";
import AuthScreen from "@/components/AuthScreen";
import AppShell from "@/components/AppShell";
import { PawPrint } from "lucide-react";

type AppView = "loading" | "landing" | "auth" | "app";

export default function Home() {
  const { isAuthenticated, loading: authLoading, checkAuth } = useAuthStore();
  const { pets, fetchPets, loading: petsLoading } = usePetStore();
  const [view, setView] = useState<AppView>("loading");

  // 1. Check session on mount
  useEffect(() => {
    checkAuth();
  }, []);

  // 2. Once auth resolves, decide view
  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      // Not logged in → show landing or keep auth if already there
      setView(prev => (prev === "auth" ? "auth" : "landing"));
    } else {
      // Logged in → load pets
      fetchPets();
    }
  }, [isAuthenticated, authLoading]);

  // 3. Once pets load, show app
  useEffect(() => {
    if (!isAuthenticated || petsLoading) return;
    setView("app");
  }, [isAuthenticated, petsLoading, pets]);

  // ── LOADING SPLASH ──
  if (view === "loading") {
    return (
      <div suppressHydrationWarning className="fixed inset-0 bg-[#FFD5A8] flex flex-col items-center justify-center gap-5 z-50 select-none">
        <div className="w-24 h-24 rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-md">
          <PawPrint className="w-12 h-12 text-white animate-bounce" />
        </div>
        <div className="text-center text-white">
          <h2 className="text-3xl font-black tracking-tight font-poppins">PawFeed</h2>
          <p className="text-xs text-white/80 mt-1">Preparing your pet dashboard...</p>
        </div>
        <div className="w-36 h-1 bg-white/20 rounded-full overflow-hidden">
          <div className="h-full bg-white w-2/3 rounded-full animate-pulse" />
        </div>
      </div>
    );
  }

  // ── LANDING PAGE (public) ──
  if (view === "landing") {
    return (
      <div suppressHydrationWarning>
        <LandingPage
          onGetStarted={() => setView("auth")}
          onSignIn={() => setView("auth")}
        />
      </div>
    );
  }

  // ── AUTH SCREEN (login / signup / onboarding all handled internally) ──
  if (view === "auth") {
    return (
      <div suppressHydrationWarning>
        <AuthScreen />
      </div>
    );
  }

  // ── MAIN APP SHELL ──
  return (
    <div suppressHydrationWarning>
      <AppShell />
    </div>
  );
}
