"use client";

import React, { useState } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { usePetStore } from "@/store/usePetStore";
import { PawPrint, Check, ArrowRight, ArrowLeft, Sparkles, User, Heart } from "lucide-react";
import api from "@/lib/api";

interface OnboardingWizardProps {
  onComplete: () => void;
}

const STEPS = [
  { id: 1, title: "Welcome to PawFeed", icon: Sparkles, desc: "Let's personalize your experience" },
  { id: 2, title: "Add Your First Pet", icon: PawPrint, desc: "Tell us about your companion" },
  { id: 3, title: "Set Daily Goals", icon: Heart, desc: "Customize care targets" },
];

const SPECIES_OPTIONS = ["Dog", "Cat", "Rabbit", "Bird", "Fish", "Hamster", "Guinea Pig", "Other"];
const ACTIVITY_LEVELS = ["Low (mostly indoors)", "Moderate (daily walks)", "High (very active)"];
const FOOD_PREFS = ["Dry Food (Kibble)", "Wet Food", "Raw Food", "Mixed", "Home-cooked"];
const COLOR_THEMES = [
  { color: "#FFD5A8", label: "Peach" },
  { color: "#FFCCE0", label: "Pink" },
  { color: "#A8D8EA", label: "Blue" },
  { color: "#B5EAD7", label: "Green" },
  { color: "#D4BBFF", label: "Purple" },
  { color: "#FFF5B7", label: "Yellow" },
];

export default function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const { user } = useAuthStore();
  const { fetchPets } = usePetStore();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // Step 2 — Pet Profile
  const [petName, setPetName] = useState("");
  const [petSpecies, setPetSpecies] = useState("Dog");
  const [petBreed, setPetBreed] = useState("");
  const [petAge, setPetAge] = useState("");
  const [petWeight, setPetWeight] = useState("");
  const [petBirthday, setPetBirthday] = useState("");
  const [petAllergies, setPetAllergies] = useState("");
  const [petConditions, setPetConditions] = useState("");
  const [petColor, setPetColor] = useState("#FFD5A8");

  // Step 3 — Goals
  const [petActivity, setPetActivity] = useState("Moderate (daily walks)");
  const [petFoodPref, setPetFoodPref] = useState("Dry Food (Kibble)");
  const [waterGoal, setWaterGoal] = useState("500");

  const progressWidth = ((step - 1) / (STEPS.length - 1)) * 100;

  const handleNext = () => {
    if (step < STEPS.length) setStep(s => s + 1);
  };

  const handleBack = () => {
    if (step > 1) setStep(s => s - 1);
  };

  const handleFinish = async () => {
    if (!petName.trim()) {
      alert("Please enter your pet's name.");
      setStep(2);
      return;
    }

    setSaving(true);
    try {
      await api.post("/pets", {
        name: petName,
        species: petSpecies,
        breed: petBreed || null,
        age: petAge ? parseFloat(petAge) : null,
        weight: petWeight ? parseFloat(petWeight) : null,
        birthday: petBirthday || null,
        allergies: petAllergies || null,
        medical_conditions: petConditions || null,
        activity_level: petActivity.split(" ")[0],
        food_preference: petFoodPref.split(" (")[0],
        water_goal: parseFloat(waterGoal) || 500,
        color_theme: petColor,
      });
      await fetchPets();
      onComplete();
    } catch (err) {
      console.error(err);
      alert("Failed to save pet profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const firstName = user?.full_name?.split(" ")[0] || "there";

  return (
    <div className="fixed inset-0 bg-gradient-to-br from-[#FFD5A8]/20 via-[var(--bg)] to-[#D4BBFF]/20 flex items-center justify-center p-4 z-50" suppressHydrationWarning>
      <div className="w-full max-w-lg bg-[var(--card)] border border-[var(--border)] rounded-3xl shadow-2xl overflow-hidden">

        {/* Progress Header */}
        <div className="p-6 pb-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#FFD5A8] flex items-center justify-center">
                <PawPrint className="w-4 h-4 text-orange-800" />
              </div>
              <span className="font-black text-base font-poppins text-[var(--text)]">PawFeed</span>
            </div>
            <span className="text-xs text-muted font-bold">Step {step} of {STEPS.length}</span>
          </div>

          {/* Step Progress Bar */}
          <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full mb-6 overflow-hidden">
            <div
              className="h-full bg-[#FFD5A8] rounded-full transition-all duration-500"
              style={{ width: `${progressWidth + 33.3}%` }}
            />
          </div>

          {/* Step indicators */}
          <div className="flex items-center justify-between mb-6">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const done = step > s.id;
              const active = step === s.id;
              return (
                <div key={s.id} className="flex flex-col items-center gap-1.5 flex-1">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center transition-all ${
                    done ? "bg-green-100 dark:bg-green-900/30" : active ? "bg-[#FFD5A8] shadow-sm" : "bg-gray-100 dark:bg-gray-800"
                  }`}>
                    {done
                      ? <Check className="w-5 h-5 text-green-600" />
                      : <Icon className={`w-5 h-5 ${active ? "text-orange-900" : "text-gray-400"}`} />
                    }
                  </div>
                  <span className={`text-[10px] font-bold text-center leading-tight ${active ? "text-[var(--text)]" : "text-muted"}`}>
                    {s.title}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Content */}
        <div className="px-6 pb-6">

          {/* ── STEP 1: WELCOME ── */}
          {step === 1 && (
            <div className="text-center py-6 animate-fadeIn">
              <div className="text-6xl mb-5">🐾</div>
              <h2 className="text-2xl font-black text-[var(--text)] font-poppins mb-3">
                Welcome, {firstName}! 👋
              </h2>
              <p className="text-sm text-muted leading-relaxed mb-6 max-w-sm mx-auto">
                PawFeed will use your pet's profile to generate personalized meal plans, nutrition targets, health reminders, and AI vet advice — all specific to your companion.
              </p>
              <div className="grid grid-cols-2 gap-3 text-left mb-8">
                {[
                  { emoji: "🍽️", text: "AI-tailored daily meal plans" },
                  { emoji: "🩺", text: "24/7 AI Vet chat assistant" },
                  { emoji: "📊", text: "Nutrition & weight tracking" },
                  { emoji: "🔥", text: "Care streaks & achievements" },
                ].map(item => (
                  <div key={item.text} className="flex items-center gap-2.5 bg-[var(--bg)] rounded-2xl p-3 border border-[var(--border)]">
                    <span className="text-lg">{item.emoji}</span>
                    <span className="text-xs font-semibold text-[var(--text)]">{item.text}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={handleNext}
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#FFD5A8] text-orange-950 font-extrabold rounded-2xl hover:opacity-90 transition-all cursor-pointer"
              >
                Let's Add Your Pet <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ── STEP 2: ADD PET ── */}
          {step === 2 && (
            <div className="animate-fadeIn">
              <h2 className="text-xl font-black text-[var(--text)] mb-1">Your Pet's Profile</h2>
              <p className="text-xs text-muted mb-5">This helps us personalize everything. You can edit it later.</p>

              <div className="flex flex-col gap-3">
                {/* Pet Name */}
                <div>
                  <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1">Pet Name *</label>
                  <input
                    type="text"
                    value={petName}
                    onChange={e => setPetName(e.target.value)}
                    placeholder="e.g. Bruno, Mochi, Whiskers"
                    className="theme-input text-sm py-2.5"
                    autoFocus
                  />
                </div>

                {/* Species */}
                <div>
                  <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1">Species *</label>
                  <div className="flex flex-wrap gap-2">
                    {SPECIES_OPTIONS.map(s => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setPetSpecies(s)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          petSpecies === s
                            ? "bg-[#FFD5A8] text-orange-950 border-[#FFD5A8]"
                            : "bg-[var(--bg)] border-[var(--border)] text-muted hover:border-gray-400"
                        }`}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Breed + Age */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1">Breed</label>
                    <input type="text" value={petBreed} onChange={e => setPetBreed(e.target.value)} placeholder="e.g. Labrador" className="theme-input text-sm py-2" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1">Age (years)</label>
                    <input type="number" step="0.5" value={petAge} onChange={e => setPetAge(e.target.value)} placeholder="e.g. 3" className="theme-input text-sm py-2" />
                  </div>
                </div>

                {/* Weight + Birthday */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1">Weight (kg)</label>
                    <input type="number" step="0.1" value={petWeight} onChange={e => setPetWeight(e.target.value)} placeholder="e.g. 12.5" className="theme-input text-sm py-2" />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1">Birthday</label>
                    <input type="date" value={petBirthday} onChange={e => setPetBirthday(e.target.value)} className="theme-input text-sm py-2" />
                  </div>
                </div>

                {/* Allergies */}
                <div>
                  <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1">Allergies / Intolerances</label>
                  <input type="text" value={petAllergies} onChange={e => setPetAllergies(e.target.value)} placeholder="e.g. chicken, dairy, grains" className="theme-input text-sm py-2" />
                </div>

                {/* Profile Color */}
                <div>
                  <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">Profile Theme Color</label>
                  <div className="flex gap-2">
                    {COLOR_THEMES.map(c => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => setPetColor(c.color)}
                        className={`w-8 h-8 rounded-xl cursor-pointer transition-transform hover:scale-110 ${petColor === c.color ? "ring-2 ring-offset-2 ring-gray-400 scale-110" : ""}`}
                        style={{ backgroundColor: c.color }}
                        title={c.label}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mt-6">
                <button onClick={handleBack} className="flex items-center gap-1 px-4 py-2.5 border border-[var(--border)] rounded-2xl text-sm font-bold text-muted hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer">
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={handleNext}
                  disabled={!petName.trim()}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#FFD5A8] text-orange-950 font-extrabold rounded-2xl hover:opacity-90 transition-all cursor-pointer disabled:opacity-40"
                >
                  Next: Set Goals <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* ── STEP 3: SET GOALS ── */}
          {step === 3 && (
            <div className="animate-fadeIn">
              <h2 className="text-xl font-black text-[var(--text)] mb-1">Daily Care Targets</h2>
              <p className="text-xs text-muted mb-5">Customize how we track {petName || "your pet"}'s care routine.</p>

              <div className="flex flex-col gap-4">
                {/* Activity Level */}
                <div>
                  <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">Activity Level</label>
                  <div className="flex flex-col gap-2">
                    {ACTIVITY_LEVELS.map(a => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setPetActivity(a)}
                        className={`flex items-center justify-between px-4 py-3 rounded-2xl border text-sm font-semibold transition-all cursor-pointer text-left ${
                          petActivity === a
                            ? "bg-[#B5EAD7]/30 border-[#B5EAD7] text-[var(--text)]"
                            : "bg-[var(--bg)] border-[var(--border)] text-muted hover:border-gray-300"
                        }`}
                      >
                        <span>{a}</span>
                        {petActivity === a && <Check className="w-4 h-4 text-green-600" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Food Preference */}
                <div>
                  <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">Food Preference</label>
                  <div className="flex flex-wrap gap-2">
                    {FOOD_PREFS.map(f => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setPetFoodPref(f)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          petFoodPref === f
                            ? "bg-[#FFD5A8] text-orange-950 border-[#FFD5A8]"
                            : "bg-[var(--bg)] border-[var(--border)] text-muted hover:border-gray-400"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Daily Water Goal */}
                <div>
                  <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1">
                    Daily Water Goal (ml) — <span className="text-[var(--text)]">{waterGoal} ml</span>
                  </label>
                  <input
                    type="range"
                    min="100"
                    max="2000"
                    step="50"
                    value={waterGoal}
                    onChange={e => setWaterGoal(e.target.value)}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer bg-gray-200 dark:bg-gray-700"
                    style={{ accentColor: "#FFD5A8" }}
                  />
                  <div className="flex justify-between text-[10px] text-muted mt-1 font-bold">
                    <span>100 ml</span>
                    <span>2000 ml</span>
                  </div>
                </div>

                {/* Summary Card */}
                <div className="bg-[var(--bg)] rounded-2xl p-4 border border-[var(--border)]">
                  <div className="text-xs font-extrabold text-[var(--text)] uppercase tracking-wider mb-2">Profile Summary</div>
                  <div className="grid grid-cols-2 gap-y-1.5 text-xs">
                    <div className="text-muted">Name</div><div className="font-bold text-[var(--text)]">{petName || "—"}</div>
                    <div className="text-muted">Species</div><div className="font-bold text-[var(--text)]">{petSpecies}</div>
                    <div className="text-muted">Age</div><div className="font-bold text-[var(--text)]">{petAge ? `${petAge} yrs` : "—"}</div>
                    <div className="text-muted">Weight</div><div className="font-bold text-[var(--text)]">{petWeight ? `${petWeight} kg` : "—"}</div>
                    <div className="text-muted">Water Goal</div><div className="font-bold text-[var(--text)]">{waterGoal} ml/day</div>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 mt-6">
                <button onClick={handleBack} className="flex items-center gap-1 px-4 py-2.5 border border-[var(--border)] rounded-2xl text-sm font-bold text-muted hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer">
                  <ArrowLeft className="w-4 h-4" /> Back
                </button>
                <button
                  onClick={handleFinish}
                  disabled={saving}
                  className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-[#FFD5A8] text-orange-950 font-extrabold rounded-2xl hover:opacity-90 transition-all cursor-pointer disabled:opacity-50"
                >
                  {saving ? (
                    <><span className="w-4 h-4 border-2 border-orange-900/30 border-t-orange-900 rounded-full animate-spin" /> Saving...</>
                  ) : (
                    <><Check className="w-4 h-4" /> Let's Go! Open Dashboard</>
                  )}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
