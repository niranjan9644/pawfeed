"use client";

import React, { useEffect, useState } from "react";
import { usePetStore } from "@/store/usePetStore";
import { useAuthStore } from "@/store/useAuthStore";
import api from "@/lib/api";
import { Flame, Droplet, Star, CheckSquare, Square, Plus, Sparkles, Utensils, Footprints, RefreshCw, AlertCircle } from "lucide-react";

interface ChecklistItem {
  id: number;
  pet_id: number;
  title: string;
  completed: boolean;
  date: string;
}

export default function DashboardScreen() {
  const { activePet, streaks, fetchActivePetStreaks } = usePetStore();
  const { user } = useAuthStore();

  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [newChecklistItem, setNewChecklistItem] = useState("");
  const [showAddChecklist, setShowAddChecklist] = useState(false);
  const [dailyTip, setDailyTip] = useState("Loading your pet's wellness tip...");
  const [loadingChecklist, setLoadingChecklist] = useState(false);
  const [quickFeedStatus, setQuickFeedStatus] = useState<string | null>(null);

  const getTodayDateStr = () => {
    const today = new Date();
    return today.toISOString().split("T")[0]; // YYYY-MM-DD
  };

  const fetchChecklist = async () => {
    if (!activePet) return;
    setLoadingChecklist(true);
    try {
      const dateStr = getTodayDateStr();
      const response = await api.get(`/pets/${activePet.id}/checklist?date=${dateStr}`);
      setChecklist(response.data);
    } catch (err) {
      console.error("Failed to load checklist.", err);
    } finally {
      setLoadingChecklist(false);
    }
  };

  const fetchTip = async () => {
    if (!activePet) return;
    setDailyTip("Fetching daily tip...");
    try {
      const response = await api.get(`/ai/daily-tip/${activePet.id}`);
      setDailyTip(response.data.tip);
    } catch (err) {
      setDailyTip("Ensure your pet gets plenty of fresh water and daily movement!");
    }
  };

  useEffect(() => {
    if (activePet) {
      fetchChecklist();
      fetchTip();
    }
  }, [activePet]);

  const handleToggleChecklist = async (item: ChecklistItem) => {
    try {
      // Optimistic update
      setChecklist(prev =>
        prev.map(i => (i.id === item.id ? { ...i, completed: !i.completed } : i))
      );
      await api.put(`/pets/checklist/${item.id}?completed=${!item.completed}`);
      // Refresh streaks as toggling might update care streak
      fetchActivePetStreaks();
    } catch (err) {
      console.error("Failed to toggle checklist item.", err);
      // Revert on error
      fetchChecklist();
    }
  };

  const handleAddChecklistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistItem.trim() || !activePet) return;
    try {
      const dateStr = getTodayDateStr();
      const response = await api.post(
        `/pets/${activePet.id}/checklist?title=${encodeURIComponent(newChecklistItem)}&date=${dateStr}`
      );
      setChecklist(prev => [...prev, response.data]);
      setNewChecklistItem("");
      setShowAddChecklist(false);
      fetchActivePetStreaks();
    } catch (err) {
      console.error("Failed to add checklist item.", err);
    }
  };

  const handleQuickFeed = async () => {
    if (!activePet) return;
    setQuickFeedStatus("Logging...");
    try {
      const now = new Date();
      const hours = now.getHours();
      let mealLabel = "Afternoon Kibble";
      if (hours < 11) mealLabel = "Morning Kibble";
      else if (hours > 17) mealLabel = "Evening Feast";

      const res = await api.post("/meals", {
        pet_id: activePet.id,
        food_type: mealLabel,
        quantity: 150.0,
        portion_size: "150g",
        calories: 220.0,
        protein: 16.0,
        fat: 6.0,
        status: "fed"
      });

      setQuickFeedStatus("Logged!");
      setTimeout(() => setQuickFeedStatus(null), 3000);

      // Check for low stock alert in response headers/data
      const lowStockMsg = res.headers["x-low-stock-warning"] || res.data.warning_message;
      if (lowStockMsg) {
        alert(lowStockMsg);
      }

      // Sync streaks and checklist
      fetchActivePetStreaks();
      // Tick "Feed" in checklist if exists
      const match = checklist.find(c => c.title.toLowerCase().includes("feed"));
      if (match && !match.completed) {
        handleToggleChecklist(match);
      }
    } catch (err) {
      console.error("Failed to log quick feed.", err);
      setQuickFeedStatus("Error");
      setTimeout(() => setQuickFeedStatus(null), 3000);
    }
  };

  const handleQuickWater = async () => {
    if (!activePet) return;
    try {
      await api.post("/meals", {
        pet_id: activePet.id,
        food_type: "Fresh Water Refill",
        quantity: 0.0,
        portion_size: "250ml",
        water_amount: 250.0,
        status: "fed"
      });
      
      // Update streaks
      fetchActivePetStreaks();
      
      // Tick "Hydration" in checklist if exists
      const match = checklist.find(c => c.title.toLowerCase().includes("hydration") || c.title.toLowerCase().includes("water"));
      if (match && !match.completed) {
        handleToggleChecklist(match);
      }
      
      alert("Logged 250ml water intake!");
    } catch (err) {
      console.error("Failed to log water.", err);
    }
  };

  const handleQuickPlay = async () => {
    if (!activePet) return;
    // Tick playtime in checklist
    const match = checklist.find(c => c.title.toLowerCase().includes("play") || c.title.toLowerCase().includes("walk"));
    if (match) {
      if (!match.completed) {
        handleToggleChecklist(match);
      }
      alert("Toggled Playtime activity!");
    } else {
      // trigger a care streak update directly
      try {
        const todayStr = getTodayDateStr();
        await api.post(`/streaks/check?pet_id=${activePet.id}`);
        fetchActivePetStreaks();
        alert("Logged activity streak tracker!");
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Get active color theme (default to orange)
  const petColor = activePet?.color_theme || "#FFD5A8";

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome Banner */}
      <div 
        className="rounded-3xl p-6 relative overflow-hidden transition-all duration-300 border border-black/5"
        style={{ backgroundColor: petColor }}
      >
        <div className="absolute right-0 bottom-0 opacity-10 font-bold text-9xl pointer-events-none">
          🐾
        </div>
        <h2 className="text-2xl md:text-3xl font-extrabold text-[#2E2E3A] font-poppins">
          Hello, {user?.full_name?.split(" ")[0] || "Pet Lover"}!
        </h2>
        <p className="text-sm md:text-base text-[#2E2E3A]/85 mt-2 max-w-md">
          {activePet 
            ? `${activePet.name} is looking healthy today. You have a ${streaks?.care_streak || 0}-day care streak active!` 
            : "Welcome to PawFeed. Register a pet to begin your care journey."}
        </p>
      </div>

      {/* STREAK ROW */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl p-3 text-center shadow-sm relative overflow-hidden">
          <div className="text-2xl animate-streakFlame inline-block mb-1">🔥</div>
          <div className="text-xl md:text-2xl font-black text-dark dark:text-white">
            {streaks?.feeding_streak || 0}
          </div>
          <div className="text-[10px] text-muted dark:text-gray-400 font-bold uppercase tracking-wider">
            Feeding
          </div>
        </div>
        
        <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl p-3 text-center shadow-sm relative overflow-hidden">
          <div className="text-2xl text-blue inline-block mb-1">💧</div>
          <div className="text-xl md:text-2xl font-black text-dark dark:text-white">
            {streaks?.hydration_streak || 0}
          </div>
          <div className="text-[10px] text-muted dark:text-gray-400 font-bold uppercase tracking-wider">
            Hydration
          </div>
        </div>

        <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl p-3 text-center shadow-sm relative overflow-hidden">
          <div className="text-2xl text-yellow-500 inline-block mb-1">⭐</div>
          <div className="text-xl md:text-2xl font-black text-dark dark:text-white">
            {streaks?.care_streak || 0}
          </div>
          <div className="text-[10px] text-muted dark:text-gray-400 font-bold uppercase tracking-wider">
            Daily Care
          </div>
        </div>
      </div>

      {/* DASHBOARD GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* CHECKLIST SECTION */}
        <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-extrabold text-lg text-dark dark:text-white flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-purple" /> Daily Tasks
            </h3>
            <button
              onClick={() => setShowAddChecklist(!showAddChecklist)}
              className="w-8 h-8 rounded-full bg-pill-bg hover:opacity-85 text-pill-color flex items-center justify-center cursor-pointer transition-all"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          {/* Add Item Input Inline */}
          {showAddChecklist && (
            <form onSubmit={handleAddChecklistItem} className="flex gap-2 mb-4 animate-bounceIn">
              <input
                type="text"
                value={newChecklistItem}
                onChange={(e) => setNewChecklistItem(e.target.value)}
                placeholder="e.g. Brush Fur"
                className="theme-input text-sm py-2"
                required
              />
              <button
                type="submit"
                className="px-4 py-2 bg-orange text-orange-950 font-bold text-xs theme-btn"
                style={{ backgroundColor: petColor }}
              >
                Add
              </button>
            </form>
          )}

          {/* Checklist Items list */}
          {loadingChecklist ? (
            <div className="text-center py-6 text-sm text-muted">Loading tasks...</div>
          ) : checklist.length === 0 ? (
            <div className="text-center py-6 text-sm text-muted">No tasks for today. Add one above!</div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {checklist.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleToggleChecklist(item)}
                  className={`flex items-center gap-3 p-3 rounded-2xl border transition-all cursor-pointer ${
                    item.completed
                      ? "bg-green-50/50 dark:bg-green-950/10 border-green-200 dark:border-green-900/30 opacity-75"
                      : "bg-gray-50/50 dark:bg-[#151c27] border-gray-100 dark:border-[#202c3d] hover:border-gray-200 dark:hover:border-gray-700"
                  }`}
                >
                  {item.completed ? (
                    <div className="w-5 h-5 rounded-md bg-green-500 text-white flex items-center justify-center text-[10px]">
                      ✓
                    </div>
                  ) : (
                    <div className="w-5 h-5 rounded-md border-2 border-gray-300 dark:border-gray-600" />
                  )}
                  <span className={`text-sm font-semibold ${item.completed ? "line-through text-gray-400" : "text-dark dark:text-gray-200"}`}>
                    {item.title}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* QUICK ACTIONS & TIP */}
        <div className="flex flex-col gap-6">
          
          {/* QUICK LOGGERS */}
          <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm">
            <h3 className="font-extrabold text-lg text-dark dark:text-white mb-4">
              Quick Log Actions
            </h3>
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={handleQuickFeed}
                disabled={quickFeedStatus === "Logging..."}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-orange/15 hover:bg-orange/25 text-[#8A4A00] dark:text-orange-300 border border-orange/10 font-bold text-xs gap-1.5 transition-all"
              >
                <Utensils className="w-5 h-5" />
                <span>{quickFeedStatus || "Log 150g Feed"}</span>
              </button>
              
              <button
                onClick={handleQuickWater}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-blue/15 hover:bg-blue/25 text-[#1F4E75] dark:text-blue-300 border border-blue/10 font-bold text-xs gap-1.5 transition-all"
              >
                <Droplet className="w-5 h-5" />
                <span>Log 250ml Water</span>
              </button>
              
              <button
                onClick={handleQuickPlay}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-green/15 hover:bg-green/25 text-[#1F5C3E] dark:text-green-300 border border-green/10 font-bold text-xs gap-1.5 transition-all"
              >
                <Footprints className="w-5 h-5" />
                <span>Log Activity</span>
              </button>
            </div>
          </div>

          {/* AI WELLNESS TIP */}
          <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm relative overflow-hidden">
            <div 
              className="absolute top-0 left-0 w-1.5 h-full"
              style={{ backgroundColor: petColor }}
            />
            <div className="flex items-center justify-between mb-3 pl-2">
              <h3 className="font-extrabold text-sm text-dark dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-orange" style={{ color: petColor }} /> AI Daily Tip
              </h3>
              <button 
                onClick={fetchTip} 
                className="text-xs text-muted hover:text-dark dark:hover:text-white flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300 italic leading-relaxed pl-2">
              &ldquo;{dailyTip}&rdquo;
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
