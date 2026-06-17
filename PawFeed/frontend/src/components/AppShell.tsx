"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { usePetStore, PetProfile } from "@/store/usePetStore";
import DashboardScreen from "./DashboardScreen";
import FeedScreen from "./FeedScreen";
import HealthScreen from "./HealthScreen";
import AIChatScreen from "./AIChatScreen";
import RecipesScreen from "./RecipesScreen";
import MoreScreen from "./MoreScreen";
import { 
  Home, Utensils, Heart, Sparkles, ChefHat, Package, 
  Sun, Moon, Bell, LogOut, ChevronDown, Plus, Edit2, Camera, X 
} from "lucide-react";

type Tab = "home" | "feed" | "health" | "ai" | "recipes" | "more";

export default function AppShell() {
  const { logout, user } = useAuthStore();
  const { pets, activePet, setActivePet, addPet, updatePet, updateAvatar } = usePetStore();

  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [dark, setDark] = useState(false);
  const [showPetDropdown, setShowPetDropdown] = useState(false);
  const [showEditPetModal, setShowEditPetModal] = useState(false);
  const [showAddPetModal, setShowAddPetModal] = useState(false);
  
  // Modal Fields
  const [petName, setPetName] = useState("");
  const [petSpecies, setPetSpecies] = useState("Dog");
  const [petBreed, setPetBreed] = useState("");
  const [petAge, setPetAge] = useState("");
  const [petWeight, setPetWeight] = useState("");
  const [petBirthday, setPetBirthday] = useState("");
  const [petAllergies, setPetAllergies] = useState("");
  const [petConditions, setPetConditions] = useState("");
  const [petActivity, setPetActivity] = useState("Moderate");
  const [petFoodPref, setPetFoodPref] = useState("Dry Food");
  const [petColor, setPetColor] = useState("#FFD5A8");
  const [petWaterGoal, setPetWaterGoal] = useState("");

  const petDropdownRef = useRef<HTMLDivElement>(null);

  // Load theme on mount
  useEffect(() => {
    const isDarkTheme = localStorage.getItem("theme") === "dark" || 
      (!("theme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches);
    
    setDark(isDarkTheme);
    document.documentElement.setAttribute("data-theme", isDarkTheme ? "dark" : "light");
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (petDropdownRef.current && !petDropdownRef.current.contains(event.target as Node)) {
        setShowPetDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleTheme = () => {
    const nextDark = !dark;
    setDark(nextDark);
    document.documentElement.setAttribute("data-theme", nextDark ? "dark" : "light");
    localStorage.setItem("theme", nextDark ? "dark" : "light");
  };

  // Open edit pet pre-fills
  const openEditPet = () => {
    if (!activePet) return;
    setPetName(activePet.name);
    setPetSpecies(activePet.species);
    setPetBreed(activePet.breed || "");
    setPetAge(activePet.age?.toString() || "");
    setPetWeight(activePet.weight?.toString() || "");
    setPetBirthday(activePet.birthday || "");
    setPetAllergies(activePet.allergies || "");
    setPetConditions(activePet.medical_conditions || "");
    setPetActivity(activePet.activity_level || "Moderate");
    setPetFoodPref(activePet.food_preference || "Dry Food");
    setPetColor(activePet.color_theme);
    setPetWaterGoal(activePet.water_goal.toString());
    setShowEditPetModal(true);
    setShowPetDropdown(false);
  };

  const openAddPet = () => {
    setPetName("");
    setPetSpecies("Dog");
    setPetBreed("");
    setPetAge("");
    setPetWeight("");
    setPetBirthday("");
    setPetAllergies("");
    setPetConditions("");
    setPetActivity("Moderate");
    setPetFoodPref("Dry Food");
    setPetColor("#FFD5A8");
    setPetWaterGoal("");
    setShowAddPetModal(true);
    setShowPetDropdown(false);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePet) return;
    const petData = {
      name: petName,
      species: petSpecies,
      breed: petBreed || null,
      age: petAge ? parseFloat(petAge) : null,
      weight: petWeight ? parseFloat(petWeight) : null,
      birthday: petBirthday || null,
      allergies: petAllergies || null,
      medical_conditions: petConditions || null,
      activity_level: petActivity,
      food_preference: petFoodPref,
      color_theme: petColor,
      water_goal: petWaterGoal ? parseFloat(petWaterGoal) : Math.round((parseFloat(petWeight) || 5) * 60)
    };
    const success = await updatePet(activePet.id, petData);
    if (success) {
      setShowEditPetModal(false);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const petData = {
      name: petName,
      species: petSpecies,
      breed: petBreed || null,
      age: petAge ? parseFloat(petAge) : null,
      weight: petWeight ? parseFloat(petWeight) : 5.0,
      birthday: petBirthday || null,
      allergies: petAllergies || null,
      medical_conditions: petConditions || null,
      activity_level: petActivity,
      food_preference: petFoodPref,
      color_theme: petColor,
      water_goal: petWaterGoal ? parseFloat(petWaterGoal) : Math.round((parseFloat(petWeight) || 5) * 60)
    };
    const success = await addPet(petData);
    if (success) {
      setShowAddPetModal(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (activePet && e.target.files && e.target.files[0]) {
      await updateAvatar(activePet.id, e.target.files[0]);
    }
  };

  const activePetColor = activePet?.color_theme || "#FFD5A8";

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg)] transition-colors duration-300">
      
      {/* 1. DESKTOP SIDEBAR NAVIGATION */}
      <aside className="hidden md:flex flex-col w-64 bg-white dark:bg-[#1a2535] border-r border-border dark:border-[#253445] p-5 gap-6 shrink-0 transition-colors duration-300">
        <div className="flex items-center gap-2.5 px-2">
          <div className="w-10 h-10 rounded-xl bg-orange flex items-center justify-center text-xl font-bold shadow-xs" style={{ backgroundColor: activePetColor }}>
            🐾
          </div>
          <div>
            <h1 className="font-extrabold text-lg text-dark dark:text-white leading-tight font-poppins">PawFeed</h1>
            <span className="text-[10px] text-muted font-bold uppercase tracking-wider">Premium Companion</span>
          </div>
        </div>

        {/* Navigation lists */}
        <nav className="flex flex-col gap-1.5 flex-1">
          {[
            { id: "home", label: "Dashboard", icon: Home },
            { id: "feed", label: "Feed & Hydration", icon: Utensils },
            { id: "health", label: "Health Logs", icon: Heart },
            { id: "ai", label: "AI Vet Suite", icon: Sparkles },
            { id: "recipes", label: "Recipes", icon: ChefHat },
            { id: "more", label: "More Features", icon: Package },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as Tab)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-sm transition-all cursor-pointer ${
                  isActive 
                    ? "text-orange-950 font-extrabold shadow-sm scale-[1.02]" 
                    : "text-gray-500 dark:text-gray-400 hover:text-dark dark:hover:text-white"
                }`}
                style={{ backgroundColor: isActive ? activePetColor : "transparent" }}
              >
                <Icon className="w-4.5 h-4.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Card & Logout */}
        <div className="border-t border-gray-100 dark:border-[#253445] pt-4 flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs font-black text-dark dark:text-white truncate max-w-[120px]">
              {user?.full_name || "Pet Lover"}
            </span>
            <span className="text-[9px] text-muted truncate max-w-[120px]">{user?.email}</span>
          </div>
          <button 
            onClick={logout}
            className="p-2 text-gray-400 hover:text-red-500 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 cursor-pointer"
            title="Log Out"
          >
            <LogOut className="w-4.5 h-4.5" />
          </button>
        </div>
      </aside>

      {/* 2. MAIN WORKSPACE */}
      <main className="flex-1 flex flex-col min-w-0 pb-20 md:pb-6">
        
        {/* TOP BAR BAR */}
        <header className="h-16 px-4 md:px-6 bg-white dark:bg-[#1a2535] border-b border-border dark:border-[#253445] flex items-center justify-between sticky top-0 z-30 transition-colors duration-300">
          
          {/* Active Pet Dropdown Toggle */}
          {activePet ? (
            <div className="relative" ref={petDropdownRef}>
              <button
                onClick={() => setShowPetDropdown(!showPetDropdown)}
                className="flex items-center gap-2 p-1.5 pr-3 bg-gray-50 dark:bg-[#151c27] hover:bg-gray-100 dark:hover:bg-gray-800/80 rounded-2xl border border-gray-100 dark:border-gray-800 transition-all cursor-pointer font-bold text-sm"
              >
                <div className="w-8 h-8 rounded-full bg-pill-bg text-pill-color overflow-hidden flex items-center justify-center shrink-0 border border-black/5">
                  {activePet.avatar_url ? (
                    <img 
                      src={`http://localhost:8000${activePet.avatar_url}`} 
                      alt={activePet.name} 
                      className="w-full h-full object-cover" 
                    />
                  ) : (
                    <span>{activePet.name[0]}</span>
                  )}
                </div>
                <span className="text-dark dark:text-gray-200">{activePet.name}</span>
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>

              {/* Dropdown Items list */}
              {showPetDropdown && (
                <div className="absolute left-0 mt-2 w-48 bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl shadow-lg p-2 flex flex-col gap-1 z-50 animate-bounceIn">
                  <span className="text-[9px] text-muted font-bold uppercase px-2 py-1 tracking-wider block">Switch Companion</span>
                  {pets.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setActivePet(p);
                        setShowPetDropdown(false);
                      }}
                      className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-semibold hover:bg-gray-50 dark:hover:bg-gray-800/60 cursor-pointer ${
                        activePet.id === p.id ? "text-orange-950 font-bold" : "text-gray-600 dark:text-gray-300"
                      }`}
                      style={{ backgroundColor: activePet.id === p.id ? p.color_theme : "transparent" }}
                    >
                      <span className="truncate">{p.name}</span>
                      {activePet.id === p.id && <span className="text-[10px]">●</span>}
                    </button>
                  ))}
                  
                  <div className="border-t border-gray-100 dark:border-[#253445] mt-1 pt-1 flex flex-col gap-0.5">
                    <button
                      onClick={openEditPet}
                      className="w-full text-left p-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/60 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit Profile
                    </button>
                    <button
                      onClick={openAddPet}
                      className="w-full text-left p-2 rounded-xl text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/60 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add New Pet
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <span className="text-sm font-bold text-muted">No pets logged</span>
          )}

          {/* Action buttons */}
          <div className="flex items-center gap-3">
            {/* Dark Mode toggle */}
            <button
              onClick={toggleTheme}
              className="w-10 h-10 rounded-full bg-gray-50 hover:bg-gray-100 dark:bg-[#151c27] dark:hover:bg-gray-800 flex items-center justify-center text-gray-500 hover:text-dark dark:hover:text-white border border-gray-100 dark:border-gray-800 cursor-pointer transition-all"
            >
              {dark ? <Sun className="w-5 h-5 text-yellow-400" /> : <Moon className="w-5 h-5 text-gray-500" />}
            </button>

            {/* Notification bell */}
            <button
              className="w-10 h-10 rounded-full bg-gray-50 hover:bg-gray-100 dark:bg-[#151c27] dark:hover:bg-gray-800 flex items-center justify-center text-gray-500 hover:text-dark dark:hover:text-white border border-gray-100 dark:border-gray-800 cursor-pointer relative"
              onClick={() => alert("All notifications caught up! 👍")}
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-red-500" />
            </button>
          </div>
        </header>

        {/* CONTAINER CONTENT */}
        <div className="p-4 md:p-6 max-w-5xl w-full mx-auto flex-1 overflow-y-auto">
          {activeTab === "home" && <DashboardScreen />}
          {activeTab === "feed" && <FeedScreen />}
          {activeTab === "health" && <HealthScreen />}
          {activeTab === "ai" && <AIChatScreen />}
          {activeTab === "recipes" && <RecipesScreen />}
          {activeTab === "more" && <MoreScreen />}
        </div>
      </main>

      {/* 3. MOBILE BOTTOM NAV BAR */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white dark:bg-[#1a2535] border-t border-border dark:border-[#253445] flex items-center justify-around z-40 transition-colors duration-300">
        {[
          { id: "home", label: "Home", icon: Home },
          { id: "feed", label: "Feed", icon: Utensils },
          { id: "health", label: "Health", icon: Heart },
          { id: "ai", label: "AI Vet", icon: Sparkles },
          { id: "recipes", label: "Recipes", icon: ChefHat },
          { id: "more", label: "More", icon: Package },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as Tab)}
              className="flex flex-col items-center justify-center flex-1 py-1 cursor-pointer transition-all"
            >
              <div 
                className="w-10 h-6.5 rounded-full flex items-center justify-center transition-all mb-0.5"
                style={{ backgroundColor: isActive ? activePetColor : "transparent", color: isActive ? "#8A4A00" : "#8A8A9A" }}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className={`text-[9px] font-bold ${isActive ? "text-dark dark:text-white" : "text-gray-400"}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* --- ADD / EDIT PET MODALS --- */}
      {(showEditPetModal || showAddPetModal) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl shadow-xl p-6 relative max-h-[85vh] overflow-y-auto">
            
            <button
              onClick={() => {
                setShowEditPetModal(false);
                setShowAddPetModal(false);
              }}
              className="absolute right-4 top-4 p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-xl font-black text-dark dark:text-white mb-4 flex items-center gap-1.5">
              🐾 {showEditPetModal ? "Edit Pet Profile" : "Register a New Companion"}
            </h3>

            {/* Avatar Upload component - EDIT ONLY */}
            {showEditPetModal && activePet && (
              <div className="flex flex-col items-center gap-2 mb-4 p-3 bg-gray-50 dark:bg-gray-800/40 rounded-2xl border border-gray-100 dark:border-gray-800">
                <div className="w-20 h-20 rounded-full bg-pill-bg text-pill-color overflow-hidden flex items-center justify-center border-2 border-white relative shadow-sm">
                  {activePet.avatar_url ? (
                    <img 
                      src={`http://localhost:8000${activePet.avatar_url}`} 
                      alt={activePet.name} 
                      className="w-full h-full object-cover" 
                    />
                  ) : (
                    <span className="text-xl font-bold">{activePet.name[0]}</span>
                  )}
                  
                  <label className="absolute inset-0 bg-black/40 flex items-center justify-center text-white opacity-0 hover:opacity-100 cursor-pointer transition-all">
                    <Camera className="w-5 h-5" />
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleAvatarUpload} 
                      className="hidden" 
                    />
                  </label>
                </div>
                <span className="text-[10px] text-muted font-bold">Hover & Click to upload avatar photo</span>
              </div>
            )}

            <form onSubmit={showEditPetModal ? handleEditSubmit : handleAddSubmit} className="flex flex-col gap-3">
              <div>
                <label>Pet Name *</label>
                <input
                  type="text"
                  value={petName}
                  onChange={(e) => setPetName(e.target.value)}
                  placeholder="e.g. Bruno"
                  className="theme-input text-sm py-2"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label>Species *</label>
                  <select
                    value={petSpecies}
                    onChange={(e) => setPetSpecies(e.target.value)}
                    className="theme-input text-sm py-2"
                  >
                    <option value="Dog">🐶 Dog</option>
                    <option value="Cat">🐱 Cat</option>
                    <option value="Rabbit">🐰 Rabbit</option>
                    <option value="Bird">🦜 Bird</option>
                    <option value="Fish">🐠 Fish</option>
                    <option value="Other">✨ Other</option>
                  </select>
                </div>
                <div>
                  <label>Breed</label>
                  <input
                    type="text"
                    value={petBreed}
                    onChange={(e) => setPetBreed(e.target.value)}
                    placeholder="e.g. Beagle"
                    className="theme-input text-sm py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label>Age (years)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={petAge}
                    onChange={(e) => setPetAge(e.target.value)}
                    placeholder="e.g. 2"
                    className="theme-input text-sm py-2"
                  />
                </div>
                <div>
                  <label>Weight (kg) *</label>
                  <input
                    type="number"
                    step="0.1"
                    value={petWeight}
                    onChange={(e) => setPetWeight(e.target.value)}
                    placeholder="e.g. 8.5"
                    className="theme-input text-sm py-2"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label>Activity Level</label>
                  <select
                    value={petActivity}
                    onChange={(e) => setPetActivity(e.target.value)}
                    className="theme-input text-sm py-2"
                  >
                    <option value="Lazy">Lazy / Low</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Active">Active</option>
                    <option value="Hyperactive">Hyperactive</option>
                  </select>
                </div>
                <div>
                  <label>Water Goal (ml)</label>
                  <input
                    type="number"
                    value={petWaterGoal}
                    onChange={(e) => setPetWaterGoal(e.target.value)}
                    placeholder="e.g. 500"
                    className="theme-input text-sm py-2"
                  />
                </div>
              </div>

              <div>
                <label>Food Preference</label>
                <select
                  value={petFoodPref}
                  onChange={(e) => setPetFoodPref(e.target.value)}
                  className="theme-input text-sm py-2"
                >
                  <option value="Dry Food">Dry Kibble</option>
                  <option value="Wet Food">Canned / Wet</option>
                  <option value="Homemade">Homemade Food</option>
                  <option value="Mixed">Mixed Diet</option>
                </select>
              </div>

              <div>
                <label>Allergies</label>
                <input
                  type="text"
                  value={petAllergies}
                  onChange={(e) => setPetAllergies(e.target.value)}
                  placeholder="e.g. Chicken, Corn"
                  className="theme-input text-sm py-2"
                />
              </div>

              <div>
                <label>Medical Conditions</label>
                <input
                  type="text"
                  value={petConditions}
                  onChange={(e) => setPetConditions(e.target.value)}
                  placeholder="e.g. Sensitive joints, None"
                  className="theme-input text-sm py-2"
                />
              </div>

              {/* Accent Color picker */}
              <div>
                <label>Theme Color Accent</label>
                <div className="flex gap-2.5 my-2">
                  {[
                    "#FFD5A8", // Peach
                    "#FFCCE0", // Pink
                    "#CCE5FF", // Blue
                    "#D4EDDA", // Green
                    "#FFF5B7", // Yellow
                    "#E8D7F1"  // Purple
                  ].map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setPetColor(color)}
                      className={`w-8 h-8 rounded-full border-2 transition-all cursor-pointer ${
                        petColor === color ? "border-dark scale-110 shadow-xs" : "border-transparent"
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditPetModal(false);
                    setShowAddPetModal(false);
                  }}
                  className="w-1/3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 theme-btn py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-2/3 text-orange-950 theme-btn py-2 text-sm font-extrabold"
                  style={{ backgroundColor: petColor }}
                >
                  Save Profile
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
