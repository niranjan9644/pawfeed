"use client";

import React, { useState } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import { usePetStore } from "@/store/usePetStore";
import { PawPrint, Mail, Lock, User, Sparkles, ChevronRight, ChevronLeft, Heart, ArrowLeft, ShieldAlert, Check, Star } from "lucide-react";

export default function AuthScreen() {
  const { login, register, forgotPassword, error, clearError } = useAuthStore();
  const { addPet } = usePetStore();

  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "onboarding">("login");
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Signup form state
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");

  // Forgot password state
  const [forgotEmail, setForgotEmail] = useState("");
  const [passwordHint, setPasswordHint] = useState<string | null>(null);

  // Pet onboarding state
  const [onboardingStep, setOnboardingStep] = useState(1);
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
  const [customWaterGoal, setCustomWaterGoal] = useState("");

  const handleModeChange = (newMode: typeof mode) => {
    clearError();
    setFormError(null);
    setSuccessMsg(null);
    setPasswordHint(null);
    setMode(newMode);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      setFormError("Please enter your credentials.");
      return;
    }
    setLoading(true);
    setFormError(null);
    await login({ email: loginEmail, password: loginPassword });
    setLoading(false);
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signupName || !signupEmail || !signupPassword) {
      setFormError("All sign up fields are required.");
      return;
    }
    setLoading(true);
    setFormError(null);
    const success = await register({
      email: signupEmail,
      password: signupPassword,
      full_name: signupName,
    });
    setLoading(false);
    if (success) {
      setMode("onboarding");
      setOnboardingStep(1);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      setFormError("Please enter your registered email address.");
      return;
    }
    setLoading(true);
    setFormError(null);
    setPasswordHint(null);
    const res = await forgotPassword(forgotEmail);
    setLoading(false);
    if (res.success) {
      setSuccessMsg("Details found.");
      if (res.hint) {
        setPasswordHint(res.hint);
      }
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!petName || !petSpecies) {
      setFormError("Pet Name and Species must be filled.");
      return;
    }

    setLoading(true);
    setFormError(null);

    const weightNum = parseFloat(petWeight) || 5.0;
    const waterGoalVal = customWaterGoal ? parseFloat(customWaterGoal) : Math.round(weightNum * 60);

    const petData = {
      name: petName,
      species: petSpecies,
      breed: petBreed || null,
      age: petAge ? parseFloat(petAge) : null,
      weight: weightNum,
      birthday: petBirthday || null,
      allergies: petAllergies || null,
      medical_conditions: petConditions || null,
      activity_level: petActivity,
      food_preference: petFoodPref,
      color_theme: petColor,
      water_goal: waterGoalVal,
      avatar_url: null,
    };

    const success = await addPet(petData);
    setLoading(false);
    if (!success) {
      setFormError("Failed to configure pet profile.");
    }
  };

  const tempWeight = parseFloat(petWeight) || 0;
  const suggestedWater = tempWeight > 0 ? Math.round(tempWeight * 60) : 500;

  return (
    <div className="min-h-screen flex bg-[var(--bg)] text-[var(--text)] transition-colors duration-300 relative overflow-hidden" suppressHydrationWarning>
      
      {/* ─── LEFT COLUMN: BRAND VISUAL SHOWCASE (Hidden on mobile) ─── */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-[#1a2535] to-[#0f1923] p-16 flex-col justify-between relative overflow-hidden border-r border-[var(--border)]">
        
        {/* Subtle decorative grid lines */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff03_1px,transparent_1px),linear-gradient(to_bottom,#ffffff03_1px,transparent_1px)] bg-[size:30px_30px] pointer-events-none" />
        
        {/* Top Branding */}
        <div className="flex items-center gap-3 relative z-10 cursor-pointer" onClick={() => window.location.reload()}>
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FFD5A8] to-[#FFCCE0] flex items-center justify-center">
            <PawPrint className="w-5 h-5 text-orange-950" />
          </div>
          <span className="font-black text-xl text-white font-poppins tracking-tight">PawFeed</span>
        </div>

        {/* Mid Features & Visual Showcase */}
        <div className="my-auto relative z-10 space-y-8 max-w-lg">
          <div className="space-y-4">
            <span className="text-xs font-black uppercase tracking-widest text-[#FFD5A8] bg-[#FFD5A8]/10 px-3.5 py-1.5 rounded-full border border-[#FFD5A8]/20">
              Clinical Grade Care
            </span>
            <h2 className="text-4xl md:text-5xl font-black text-white font-poppins leading-tight">
              Streamline Pet Nutrition With AI
            </h2>
            <p className="text-sm text-white/70 leading-relaxed">
              Unlock context-aware meal portion scheduling, instant clinical vet triage checkers, and comprehensive PDF health scorecards.
            </p>
          </div>

          <div className="space-y-4 pt-4">
            {[
              "Personalized daily macro guidelines & caloric calculations",
              "24/7 Context-aware Virtual Clinical Vet Assistant",
              "Inventory triggers and routine treatment alerts"
            ].map(item => (
              <div key={item} className="flex items-center gap-3 text-xs text-white/80 font-semibold">
                <div className="w-5 h-5 rounded-full bg-[#B5EAD7]/20 flex items-center justify-center shrink-0 border border-[#B5EAD7]/30">
                  <Check className="w-3.5 h-3.5 text-[#B5EAD7]" />
                </div>
                {item}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Testimonial Banner */}
        <div className="relative z-10 bg-white/5 border border-white/10 rounded-2xl p-5 backdrop-blur-sm max-w-md">
          <div className="flex gap-1 mb-2">
            {[1, 2, 3, 4, 5].map(i => (
              <Star key={i} className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
            ))}
          </div>
          <p className="text-xs text-white/80 italic leading-relaxed mb-3">
            &ldquo;PawFeed'sPortions calculator corrected early signs of calorie deficiency in our Labrador. Absolutely outstanding clinical calculations.&rdquo;
          </p>
          <div className="flex items-center gap-2">
            <span className="text-[10px] bg-[#FFD5A8] text-orange-950 font-black px-2 py-0.5 rounded">DVM</span>
            <span className="text-xs text-white font-bold">Dr. Elizabeth Vance, DVM</span>
          </div>
        </div>

      </div>

      {/* ─── RIGHT COLUMN: AUTHENTICATION FORM ─── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 md:p-16 relative z-10 overflow-y-auto">
        
        {/* Subtle grid lines for right side */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808005_1px,transparent_1px),linear-gradient(to_bottom,#80808005_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

        {/* Mobile-only logo display */}
        <div className="absolute top-6 left-6 flex items-center gap-2 lg:hidden cursor-pointer" onClick={() => window.location.reload()}>
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#FFD5A8] to-[#FFCCE0] flex items-center justify-center">
            <PawPrint className="w-4 h-4 text-orange-950" />
          </div>
          <span className="font-black text-base tracking-tight font-poppins">PawFeed</span>
        </div>

        {/* Form Container Box */}
        <div className="w-full max-w-sm space-y-8 py-10">
          
          {/* Header text */}
          <div className="space-y-2">
            <h1 className="text-3xl font-black tracking-tight font-poppins">
              {mode === "login" && "Sign In"}
              {mode === "signup" && "Create Account"}
              {mode === "forgot" && "Reset Password"}
              {mode === "onboarding" && "Setup Pet Dossier"}
            </h1>
            <p className="text-xs text-muted font-semibold">
              {mode === "login" && "Enter your registered credentials below."}
              {mode === "signup" && "Register your profile to setup daily nutritional targets."}
              {mode === "forgot" && "We will check and show your password hints."}
              {mode === "onboarding" && "Customize your pet's base profile."}
            </p>
          </div>

          {/* Errors / Success alerts */}
          {(error || formError) && (
            <div className="p-3.5 bg-red-50 dark:bg-red-950/20 text-red-800 dark:text-red-300 rounded-2xl text-xs font-bold border border-red-200 dark:border-red-900/40 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-500" />
              <span>{formError || error}</span>
            </div>
          )}
          {successMsg && (
            <div className="p-3.5 bg-green-50 dark:bg-green-950/20 text-green-800 dark:text-green-300 rounded-2xl text-xs font-bold border border-green-200 dark:border-green-900/40">
              {successMsg}
            </div>
          )}

          {/* ─── SIGN IN MODE ─── */}
          {mode === "login" && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    placeholder="name@domain.com"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className="pl-11 theme-input text-sm py-3"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1.5">
                  <label className="text-[10px] font-black uppercase tracking-wider text-muted">Password</label>
                  <button
                    type="button"
                    onClick={() => handleModeChange("forgot")}
                    className="text-[10px] text-orange-500 font-bold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="pl-11 theme-input text-sm py-3"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-[#FFD5A8] to-[#FFCCE0] text-orange-950 text-sm font-extrabold rounded-2xl hover:shadow-md transition-all hover:scale-102 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 pt-3"
              >
                {loading ? "Authenticating..." : "Sign In to Dashboard"}
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-[var(--border)]"></div>
                <span className="flex-shrink mx-4 text-[9px] text-muted font-black uppercase tracking-widest">or Quick Access</span>
                <div className="flex-grow border-t border-[var(--border)]"></div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setLoginEmail("admin@pawfeed.com");
                  setLoginPassword("admin123");
                  setTimeout(() => {
                    const submitBtn = document.querySelector("button[type='submit']") as HTMLButtonElement;
                    submitBtn?.click();
                  }, 50);
                }}
                className="w-full py-3 bg-gray-50 dark:bg-gray-800/40 text-[var(--text)] text-xs font-bold rounded-2xl border border-[var(--border)] hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
              >
                ⚡ Instant Access (Demo Administrator)
              </button>

              <div className="text-center text-xs text-muted mt-6 font-semibold pt-2">
                Don&apos;t have an account?{" "}
                <button
                  type="button"
                  onClick={() => handleModeChange("signup")}
                  className="text-orange-500 font-extrabold hover:underline"
                >
                  Create Account Free
                </button>
              </div>
            </form>
          )}

          {/* ─── SIGN UP MODE ─── */}
          {mode === "signup" && (
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="e.g. Sarah Mitchell"
                    value={signupName}
                    onChange={(e) => setSignupName(e.target.value)}
                    className="pl-11 theme-input text-sm py-3"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    placeholder="name@domain.com"
                    value={signupEmail}
                    onChange={(e) => setSignupEmail(e.target.value)}
                    className="pl-11 theme-input text-sm py-3"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
                  <input
                    type="password"
                    placeholder="Minimum 6 characters"
                    value={signupPassword}
                    onChange={(e) => setSignupPassword(e.target.value)}
                    className="pl-11 theme-input text-sm py-3"
                    required
                    minLength={6}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-[#FFCCE0] to-[#D4BBFF]/50 text-pink-950 text-sm font-extrabold rounded-2xl hover:shadow-md transition-all hover:scale-102 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 pt-3"
              >
                {loading ? "Registering account..." : "Register & Start"}
                <Sparkles className="w-4 h-4" />
              </button>

              <div className="text-center text-xs text-muted mt-6 font-semibold pt-2">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => handleModeChange("login")}
                  className="text-orange-500 font-extrabold hover:underline"
                >
                  Sign In
                </button>
              </div>
            </form>
          )}

          {/* ─── FORGOT PASSWORD MODE ─── */}
          {mode === "forgot" && (
            <form onSubmit={handleForgotSubmit} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1.5">Registered Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-3.5 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    placeholder="name@domain.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="pl-11 theme-input text-sm py-3"
                    required
                  />
                </div>
              </div>

              {passwordHint && (
                <div className="p-3.5 bg-purple-50 dark:bg-purple-950/20 text-[#4A1A8A] dark:text-purple-300 rounded-2xl text-xs border border-purple-100 dark:border-purple-900 font-semibold leading-relaxed">
                  <strong>Password Hint:</strong> {passwordHint}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 bg-gradient-to-r from-[#FFF5B7] to-[#FFD5A8] text-orange-950 text-sm font-extrabold rounded-2xl hover:shadow-md transition-all hover:scale-102 cursor-pointer disabled:opacity-50"
              >
                {loading ? "Verifying..." : "Retrieve Password Hint"}
              </button>

              <button
                type="button"
                onClick={() => handleModeChange("login")}
                className="w-full py-2.5 bg-gray-50 dark:bg-gray-800/40 text-muted text-xs font-bold rounded-2xl border border-[var(--border)] hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors cursor-pointer"
              >
                Back to Login
              </button>
            </form>
          )}

          {/* ─── ONBOARDING WIZARD ─── */}
          {mode === "onboarding" && (
            <form onSubmit={handleOnboardingSubmit} className="space-y-5">
              
              {/* Progress counter */}
              <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3">
                {[1, 2, 3].map((stepNo) => (
                  <div key={stepNo} className="flex items-center gap-1.5">
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black transition-all ${
                        onboardingStep === stepNo
                          ? "bg-orange-400 text-orange-950 scale-105"
                          : onboardingStep > stepNo
                          ? "bg-emerald-500 text-white"
                          : "bg-gray-100 dark:bg-gray-800 text-muted"
                      }`}
                    >
                      {stepNo}
                    </div>
                    <span className={`text-[9px] font-black uppercase tracking-wider ${onboardingStep === stepNo ? "text-[var(--text)]" : "text-muted"}`}>
                      {stepNo === 1 ? "Basics" : stepNo === 2 ? "Nutrition" : "Visual"}
                    </span>
                  </div>
                ))}
              </div>

              {/* STEP 1: BASICS */}
              {onboardingStep === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Pet Name *</label>
                    <input
                      type="text"
                      value={petName}
                      onChange={(e) => setPetName(e.target.value)}
                      placeholder="e.g. Bruno"
                      className="theme-input text-sm py-2.5"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Species *</label>
                      <select
                        value={petSpecies}
                        onChange={(e) => setPetSpecies(e.target.value)}
                        className="theme-input text-xs py-2.5 cursor-pointer bg-[var(--card)]"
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
                      <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Breed</label>
                      <input
                        type="text"
                        value={petBreed}
                        onChange={(e) => setPetBreed(e.target.value)}
                        placeholder="e.g. Golden"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Age (years)</label>
                      <input
                        type="number"
                        step="0.1"
                        value={petAge}
                        onChange={(e) => setPetAge(e.target.value)}
                        placeholder="e.g. 3"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Weight (kg) *</label>
                      <input
                        type="number"
                        step="0.1"
                        value={petWeight}
                        onChange={(e) => setPetWeight(e.target.value)}
                        placeholder="e.g. 15.2"
                        className="theme-input text-sm py-2"
                        required
                      />
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => {
                      if (!petName || !petWeight) {
                        setFormError("Pet Name and Weight fields are required.");
                      } else {
                        setFormError(null);
                        setOnboardingStep(2);
                      }
                    }}
                    className="w-full mt-4 py-3 bg-[#FFD5A8] text-orange-950 text-xs font-black rounded-xl hover:shadow-sm transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    Continue: Dietary Config <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* STEP 2: DIETARY */}
              {onboardingStep === 2 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Activity Level</label>
                      <select
                        value={petActivity}
                        onChange={(e) => setPetActivity(e.target.value)}
                        className="theme-input text-xs py-2 cursor-pointer bg-[var(--card)]"
                      >
                        <option value="Lazy">Lazy / Low</option>
                        <option value="Moderate">Moderate</option>
                        <option value="Active">Active</option>
                        <option value="Hyperactive">Hyperactive</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Food Type</label>
                      <select
                        value={petFoodPref}
                        onChange={(e) => setPetFoodPref(e.target.value)}
                        className="theme-input text-xs py-2 cursor-pointer bg-[var(--card)]"
                      >
                        <option value="Dry Food">Dry Kibble</option>
                        <option value="Wet Food">Wet / Canned</option>
                        <option value="Homemade">Homemade</option>
                        <option value="Mixed">Mixed Diet</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Daily Water Goal (ml)</label>
                    <input
                      type="number"
                      value={customWaterGoal}
                      onChange={(e) => setCustomWaterGoal(e.target.value)}
                      placeholder={`Suggested: ${suggestedWater} ml`}
                      className="theme-input text-sm py-2"
                    />
                    <p className="text-[9px] text-muted mt-1 leading-relaxed">
                      Leave blank to calculate based on weight (60ml/kg).
                    </p>
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Allergies</label>
                    <input
                      type="text"
                      value={petAllergies}
                      onChange={(e) => setPetAllergies(e.target.value)}
                      placeholder="e.g. Chicken, Wheat"
                      className="theme-input text-sm py-2"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Medical Conditions</label>
                    <input
                      type="text"
                      value={petConditions}
                      onChange={(e) => setPetConditions(e.target.value)}
                      placeholder="e.g. Renal target, None"
                      className="theme-input text-sm py-2"
                    />
                  </div>

                  <div className="flex gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => setOnboardingStep(1)}
                      className="w-1/3 py-2.5 bg-gray-50 dark:bg-gray-800 text-muted border border-[var(--border)] rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnboardingStep(3)}
                      className="w-2/3 py-2.5 bg-[#FFD5A8] text-orange-950 rounded-xl text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                    >
                      Next: UI Style <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 3: STYLE */}
              {onboardingStep === 3 && (
                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-wider text-muted block mb-1">Select Theme Color Accent</label>
                  <p className="text-[10px] text-muted leading-relaxed">
                    Tailor highlights and menu styles across panels for {petName || "your pet"}.
                  </p>

                  <div className="grid grid-cols-3 gap-2.5 my-2">
                    {[
                      { label: "Peach", value: "#FFD5A8" },
                      { label: "Pink", value: "#FFCCE0" },
                      { label: "Blue", value: "#CCE5FF" },
                      { label: "Green", value: "#D4EDDA" },
                      { label: "Yellow", value: "#FFF5B7" },
                      { label: "Purple", value: "#E8D7F1" },
                    ].map((color) => (
                      <button
                        key={color.value}
                        type="button"
                        onClick={() => setPetColor(color.value)}
                        className={`h-11 rounded-xl flex items-center justify-center font-bold text-[10px] border-2 transition-all cursor-pointer ${
                          petColor === color.value
                            ? "border-orange-500 scale-102"
                            : "border-transparent opacity-80"
                        }`}
                        style={{ backgroundColor: color.value, color: "#1a2535" }}
                      >
                        {color.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => setOnboardingStep(2)}
                      className="w-1/3 py-2.5 bg-gray-50 dark:bg-gray-800 text-muted border border-[var(--border)] rounded-xl text-xs font-bold cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-2/3 py-2.5 bg-gradient-to-r from-[#B5EAD7] to-[#A8D8EA] text-emerald-950 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {loading ? "Creating Profile..." : "Complete Setup"}
                      <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" />
                    </button>
                  </div>
                </div>
              )}
            </form>
          )}

        </div>
      </div>

    </div>
  );
}
