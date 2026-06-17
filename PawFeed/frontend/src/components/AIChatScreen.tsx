"use client";

import React, { useEffect, useState, useRef } from "react";
import { usePetStore } from "@/store/usePetStore";
import api from "@/lib/api";
import { 
  MessageSquare, ShieldAlert, Sparkles, ChefHat, FileText, Send, 
  User, RefreshCw, AlertTriangle, CheckSquare, Heart 
} from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface SymptomReport {
  urgency: "Safe" | "Warning" | "Emergency";
  explanation: string;
  actions: string[];
  vet_advice: string;
}

interface MealPlan {
  breakfast: {
    name: string;
    ingredients: string[];
    nutrition: {
      protein: string;
      carbs: string;
      fat: string;
      calories: string;
    };
    time: string;
  };
  lunch: {
    name: string;
    ingredients: string[];
    nutrition: {
      protein: string;
      carbs: string;
      fat: string;
      calories: string;
    };
    time: string;
  };
  dinner: {
    name: string;
    ingredients: string[];
    nutrition: {
      protein: string;
      carbs: string;
      fat: string;
      calories: string;
    };
    time: string;
  };
  snacks?: {
    name: string;
    ingredients: string[];
    nutrition: {
      protein: string;
      carbs: string;
      fat: string;
      calories: string;
    };
    time: string;
  };
  water_recommendation: number;
  calories_total: number;
}

interface WeeklyReport {
  summary: string;
  nutrition_status: string;
  hydration_status: string;
  activity_recommendation: string;
  vet_checklist: string[];
}

export default function AIChatScreen() {
  const { activePet } = usePetStore();

  const [toolTab, setToolTab] = useState<"chat" | "symptoms" | "meals" | "report">("chat");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // VET CHAT STATE
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState("");
  const [sendingChat, setSendingChat] = useState(false);
  const [loadingChatHistory, setLoadingChatHistory] = useState(false);

  // SYMPTOM CHECKER STATE
  const [symptomList, setSymptomList] = useState([
    { name: "Vomiting 🤢", checked: false },
    { name: "Lethargy / Sleepy 😴", checked: false },
    { name: "Diarrhea 💩", checked: false },
    { name: "Loss of Appetite 🍽️", checked: false },
    { name: "Coughing / Sneezing 🤧", checked: false },
    { name: "Itching / Scratching 🐜", checked: false },
    { name: "Limping / Stiffness 🦵", checked: false },
  ]);
  const [customDescription, setCustomDescription] = useState("");
  const [symptomResult, setSymptomResult] = useState<SymptomReport | null>(null);
  const [checkingSymptoms, setCheckingSymptoms] = useState(false);

  // MEAL PLANNER STATE
  const [mealPlan, setMealPlan] = useState<MealPlan | null>(null);
  const [generatingMealPlan, setGeneratingMealPlan] = useState(false);

  // WEEKLY REPORT STATE
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReport | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  // Auto scroll chat
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load chat history on pet change
  const loadChatHistory = async () => {
    if (!activePet) return;
    setLoadingChatHistory(true);
    try {
      const response = await api.get(`/ai/chat/history/${activePet.id}`);
      setMessages(response.data);
    } catch (err) {
      console.error("Failed to load chat history.", err);
    } finally {
      setLoadingChatHistory(false);
    }
  };

  useEffect(() => {
    if (activePet) {
      loadChatHistory();
      setSymptomResult(null);
      setMealPlan(null);
      setWeeklyReport(null);
    }
  }, [activePet]);

  // VET CHAT SUBMIT
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !activePet || sendingChat) return;

    const userText = inputMessage;
    setInputMessage("");
    setMessages(prev => [...prev, { role: "user", content: userText }]);
    setSendingChat(true);

    try {
      const res = await api.post("/ai/chat", {
        pet_id: activePet.id,
        message: userText
      });
      setMessages(prev => [...prev, { role: "assistant", content: res.data.response }]);
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: "assistant", content: "Error: I couldn't reach the AI Vet service. Please verify your connection." }]);
    } finally {
      setSendingChat(false);
    }
  };

  // SYMPTOM CHECKER SUBMIT
  const handleCheckSymptoms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePet || checkingSymptoms) return;

    const selected = symptomList.filter(s => s.checked).map(s => s.name);
    if (selected.length === 0 && !customDescription.trim()) {
      alert("Please select at least one symptom or describe the issue.");
      return;
    }

    setCheckingSymptoms(true);
    setSymptomResult(null);
    try {
      const res = await api.post("/ai/symptom-check", {
        pet_id: activePet.id,
        symptoms: selected,
        description: customDescription
      });
      setSymptomResult(res.data);
    } catch (err) {
      console.error(err);
      alert("Symptom evaluation failed.");
    } finally {
      setCheckingSymptoms(false);
    }
  };

  // MEAL PLAN GENERATION
  const handleGenerateMealPlan = async () => {
    if (!activePet || generatingMealPlan) return;
    setGeneratingMealPlan(true);
    setMealPlan(null);
    try {
      const res = await api.post("/ai/meal-plan", {
        pet_id: activePet.id
      });
      setMealPlan(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to create meal plan.");
    } finally {
      setGeneratingMealPlan(false);
    }
  };

  // WEEKLY REPORT CARD GENERATION
  const handleGenerateReport = async () => {
    if (!activePet || generatingReport) return;
    setGeneratingReport(true);
    setWeeklyReport(null);
    try {
      const res = await api.get(`/ai/weekly-report/${activePet.id}`);
      setWeeklyReport(res.data);
    } catch (err) {
      console.error(err);
      alert("Failed to generate weekly report.");
    } finally {
      setGeneratingReport(false);
    }
  };

  const petColor = activePet?.color_theme || "#FFD5A8";

  return (
    <div className="flex flex-col gap-6 h-[calc(100vh-200px)] md:h-[calc(100vh-140px)]">
      
      {/* AI SUITE TABS SWITCHER */}
      <div className="flex bg-white dark:bg-[#1a2535] p-1.5 rounded-2xl border border-border dark:border-[#253445] shadow-xs shrink-0">
        {[
          { key: "chat", label: "Vet Chat", icon: MessageSquare },
          { key: "symptoms", label: "Symptoms", icon: ShieldAlert },
          { key: "meals", label: "Meal Plan", icon: ChefHat },
          { key: "report", label: "Report Card", icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = toolTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setToolTab(tab.key as any)}
              className={`flex-1 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 py-2 rounded-xl font-bold text-[10px] sm:text-xs md:text-sm transition-all cursor-pointer ${
                isActive 
                  ? "text-orange-950 font-extrabold shadow-sm" 
                  : "text-gray-500 dark:text-gray-400 hover:text-dark dark:hover:text-white"
              }`}
              style={{ backgroundColor: isActive ? petColor : "transparent" }}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ACTIVE SCREEN CONTAINER */}
      <div className="flex-1 min-h-0 bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm overflow-hidden flex flex-col">
        
        {/* --- 1. VET CHAT SCREEN --- */}
        {toolTab === "chat" && (
          <div className="flex flex-col h-full">
            <div className="border-b border-gray-100 dark:border-[#202c3d] pb-3 mb-4 shrink-0 flex items-center justify-between">
              <div>
                <h4 className="font-extrabold text-base text-dark dark:text-white">Chat with AI Vet Assistant</h4>
                <p className="text-[10px] text-muted">Ask about diet recommendations, behaviour changes, or wellness tips.</p>
              </div>
              <button 
                onClick={loadChatHistory} 
                className="text-[10px] bg-pill-bg text-pill-color font-bold px-2.5 py-1 rounded-lg hover:opacity-85 flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> Refresh
              </button>
            </div>

            {/* Message Area */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-2 mb-4 scrollbar">
              {loadingChatHistory ? (
                <div className="text-center py-12 text-sm text-muted">Loading history...</div>
              ) : messages.length === 0 ? (
                <div className="text-center py-12 text-sm text-muted">
                  🐾 Hello! I am your AI Vet Assistant. Ask me anything about {activePet?.name || "your pet"}&apos;s care or wellness!
                </div>
              ) : (
                messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex gap-3 max-w-[85%] ${
                      msg.role === "user" ? "ml-auto flex-row-reverse" : ""
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-sm font-bold ${
                      msg.role === "user" ? "bg-purple text-purple-950" : "bg-orange text-orange-950"
                    }`} style={{ backgroundColor: msg.role === "user" ? "#E8D7F1" : petColor }}>
                      {msg.role === "user" ? "👤" : "🩺"}
                    </div>
                    <div className={`p-3.5 rounded-2xl text-sm leading-relaxed ${
                      msg.role === "user" 
                        ? "bg-purple/10 text-dark dark:text-gray-100 rounded-tr-none" 
                        : "bg-gray-50 dark:bg-gray-800 text-dark dark:text-gray-100 rounded-tl-none"
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                ))
              )}
              {sendingChat && (
                <div className="flex gap-3 max-w-[85%]">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm bg-orange text-orange-950" style={{ backgroundColor: petColor }}>
                    🩺
                  </div>
                  <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-800 text-xs text-muted flex items-center gap-1.5 rounded-tl-none font-semibold">
                    <span className="w-2 h-2 rounded-full bg-gray-400 animate-ping" />
                    <span>AI Vet is analyzing...</span>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Input Form */}
            <form onSubmit={handleSendMessage} className="flex gap-2 shrink-0">
              <input
                type="text"
                placeholder={`Ask about ${activePet?.name || "your pet"}...`}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                className="theme-input text-sm py-3"
                disabled={sendingChat}
              />
              <button
                type="submit"
                disabled={sendingChat || !inputMessage.trim()}
                className="p-3 bg-orange text-orange-950 theme-btn flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: petColor }}
              >
                <Send className="w-5 h-5" />
              </button>
            </form>
          </div>
        )}

        {/* --- 2. SYMPTOM CHECKER --- */}
        {toolTab === "symptoms" && (
          <div className="flex flex-col h-full overflow-y-auto pr-2">
            <h4 className="font-extrabold text-base text-dark dark:text-white mb-1 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-red-500 animate-pulse" /> Pet Symptom Checker & Triage
            </h4>
            <p className="text-xs text-muted mb-4 border-b border-gray-100 dark:border-[#202c3d] pb-2">
              Select symptoms and receive emergency guidelines immediately. (Not a substitute for active vet visit).
            </p>

            <form onSubmit={handleCheckSymptoms} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {symptomList.map((sym, idx) => (
                  <label 
                    key={sym.name} 
                    className={`flex items-center gap-2.5 p-3 rounded-xl border text-sm font-semibold cursor-pointer transition-all ${
                      sym.checked 
                        ? "bg-red-50/50 dark:bg-red-950/10 border-red-200 dark:border-red-900" 
                        : "bg-gray-50/30 dark:bg-[#151c27] border-gray-100 dark:border-[#202c3d] hover:border-gray-200"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={sym.checked}
                      onChange={() => {
                        setSymptomList(prev => 
                          prev.map((s, i) => i === idx ? { ...s, checked: !s.checked } : s)
                        );
                      }}
                      className="w-4 h-4 rounded text-red-500"
                    />
                    <span>{sym.name}</span>
                  </label>
                ))}
              </div>

              <div>
                <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1.5">Describe Behaviors & Details</label>
                <textarea
                  value={customDescription}
                  onChange={(e) => setCustomDescription(e.target.value)}
                  placeholder="e.g. Bruno is coughing since this morning, seems to gag. No fever detected. Still drinking water."
                  className="theme-input text-sm"
                  rows={3}
                />
              </div>

              <button
                type="submit"
                disabled={checkingSymptoms}
                className="w-full py-3 bg-red-100 hover:bg-red-200 text-red-800 font-extrabold theme-btn text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {checkingSymptoms ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> Evaluating Symptoms...
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4" /> Run Urgent Symptom Checker
                  </>
                )}
              </button>
            </form>

            {/* Result Report */}
            {symptomResult && (
              <div className="mt-6 border border-border dark:border-[#253445] rounded-3xl p-5 bg-gray-50/50 dark:bg-[#151c27] animate-bounceIn">
                <div className="flex items-center justify-between mb-4 border-b border-gray-100 dark:border-[#202c3d] pb-2">
                  <h5 className="font-extrabold text-sm text-dark dark:text-white uppercase tracking-wide">Triage Assessment</h5>
                  <span className={`px-3 py-1 rounded-full font-black text-xs uppercase ${
                    symptomResult.urgency === "Emergency" 
                      ? "bg-red-600 text-white animate-pulse"
                      : symptomResult.urgency === "Warning"
                      ? "bg-orange text-orange-950"
                      : "bg-green-100 text-green-800 dark:bg-green-950/20 dark:text-green-300"
                  }`}>
                    🚨 Severity: {symptomResult.urgency}
                  </span>
                </div>
                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                  {symptomResult.explanation}
                </p>
                
                {symptomResult.actions && symptomResult.actions.length > 0 && (
                  <div className="mt-4">
                    <span className="text-xs font-bold text-muted uppercase tracking-wider">Recommended Actions:</span>
                    <ul className="list-disc list-inside text-xs mt-2 space-y-1.5 text-gray-600 dark:text-gray-400">
                      {symptomResult.actions.map((act, i) => (
                        <li key={i}>{act}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {symptomResult.vet_advice && (
                  <div className="mt-4 p-3 bg-red-50/50 dark:bg-red-950/10 border-l-4 border-red-500 rounded-r-xl text-xs text-red-900 dark:text-red-300">
                    <strong>Vet Triage Warning:</strong> {symptomResult.vet_advice}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* --- 3. MEAL PLANNER --- */}
        {toolTab === "meals" && (
          <div className="flex flex-col h-full overflow-y-auto pr-2">
            <h4 className="font-extrabold text-base text-dark dark:text-white mb-1 flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-orange" style={{ color: petColor }} /> AI Daily Meal Planner
            </h4>
            <p className="text-xs text-muted mb-4 border-b border-gray-100 dark:border-[#202c3d] pb-2">
              Generates a tailored dietary plan based on pet species, breed, age, weight, and allergy constraints.
            </p>

            {!mealPlan ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <ChefHat className="w-12 h-12 text-gray-300 mb-3" />
                <p className="text-sm text-gray-500 max-w-xs mb-4">
                  Request a daily custom portion plan with ingredients and prep steps for {activePet?.name}.
                </p>
                <button
                  onClick={handleGenerateMealPlan}
                  disabled={generatingMealPlan}
                  className="px-6 py-3 bg-orange text-orange-950 font-extrabold text-sm theme-btn flex items-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: petColor }}
                >
                  {generatingMealPlan ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" /> Cooking meal plan...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Generate {activePet?.name}&apos;s Meal Plan
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-5 animate-bounceIn">
                <div className="flex items-center justify-between p-4 bg-orange/10 rounded-2xl border border-orange/15 text-orange-900 dark:text-orange-200">
                  <div className="text-xs sm:text-sm font-bold flex flex-col sm:flex-row gap-2 sm:gap-4">
                    <span><strong>Daily Energy Target:</strong> {mealPlan.calories_total} kcal/day</span>
                    <span><strong>Water Goal:</strong> {mealPlan.water_recommendation} ml</span>
                  </div>
                  <button 
                    onClick={handleGenerateMealPlan}
                    className="text-xs text-orange font-bold flex items-center gap-1 bg-white/55 dark:bg-[#1f2d3d] px-2.5 py-1 rounded-lg hover:opacity-90"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Re-create
                  </button>
                </div>

                <div className="space-y-4">
                  {[
                    { title: "🌅 Breakfast", data: mealPlan.breakfast },
                    { title: "☀️ Lunch", data: mealPlan.lunch },
                    { title: "🌌 Dinner", data: mealPlan.dinner },
                    ...(mealPlan.snacks ? [{ title: "🍗 Snacks & Treats", data: mealPlan.snacks }] : [])
                  ].map((meal, idx) => {
                    if (!meal.data) return null;
                    return (
                      <div key={idx} className="border border-border dark:border-[#253445] rounded-2xl p-4 bg-gray-50/30 dark:bg-[#151c27]">
                        <div className="flex justify-between items-start border-b border-gray-100 dark:border-gray-800 pb-2 mb-2">
                          <h5 className="font-extrabold text-sm text-dark dark:text-white flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-lg bg-orange/20 text-orange-950 dark:text-orange-200 text-xs font-black" style={{ backgroundColor: petColor + "40" }}>
                              {meal.title}
                            </span>
                            {meal.data.name}
                          </h5>
                          <span className="text-[10px] text-muted font-bold">{meal.data.time}</span>
                        </div>
                        
                        <div className="mt-2">
                          <span className="text-[10px] text-muted uppercase tracking-wider font-bold">Ingredients:</span>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {meal.data.ingredients && meal.data.ingredients.map((ing, i) => (
                              <span key={i} className="text-xs bg-white dark:bg-gray-800 px-2 py-0.5 rounded-lg border border-gray-100 dark:border-gray-700 font-semibold">
                                {ing}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-3 bg-gray-50/80 dark:bg-gray-800/40 p-2.5 rounded-xl text-xs flex flex-wrap gap-x-4 gap-y-1 text-gray-500 font-bold border border-gray-100/30 dark:border-gray-800">
                          <span>🔥 Calories: {meal.data.nutrition?.calories || "N/A"}</span>
                          <span>🥩 Protein: {meal.data.nutrition?.protein || "N/A"}</span>
                          <span>🌾 Carbs: {meal.data.nutrition?.carbs || "N/A"}</span>
                          <span>🥑 Fat: {meal.data.nutrition?.fat || "N/A"}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* --- 4. WEEKLY REPORT --- */}
        {toolTab === "report" && (
          <div className="flex flex-col h-full overflow-y-auto pr-2">
            <h4 className="font-extrabold text-base text-dark dark:text-white mb-1 flex items-center gap-2">
              <FileText className="w-5 h-5 text-purple" /> AI Weekly Wellness Report Card
            </h4>
            <p className="text-xs text-muted mb-4 border-b border-gray-100 dark:border-[#202c3d] pb-2">
              Analyzes actual feed and water logs logged over the past 7 days to evaluate calories, hydration patterns, and pet wellness.
            </p>

            {!weeklyReport ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="w-12 h-12 text-gray-300 mb-3" />
                <p className="text-sm text-gray-500 max-w-xs mb-4">
                  Compile dashboard entries and generate a full wellness assessment and checklist for {activePet?.name}.
                </p>
                <button
                  onClick={handleGenerateReport}
                  disabled={generatingReport}
                  className="px-6 py-3 bg-orange text-orange-950 font-extrabold text-sm theme-btn flex items-center gap-1.5 cursor-pointer"
                  style={{ backgroundColor: petColor }}
                >
                  {generatingReport ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" /> Compiling logs...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" /> Generate Weekly Report Card
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-4 animate-bounceIn">
                <div className="border border-border dark:border-[#253445] rounded-3xl p-5 bg-gray-50/30 dark:bg-[#151c27] space-y-4">
                  <div>
                    <h5 className="font-bold text-sm text-dark dark:text-white uppercase tracking-wider text-muted">Weekly Summary</h5>
                    <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300 mt-2 italic">
                      &ldquo;{weeklyReport.summary}&rdquo;
                    </p>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                    <div>
                      <span className="text-[10px] text-muted font-bold uppercase tracking-wider block">Nutrition Status</span>
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mt-1">{weeklyReport.nutrition_status}</p>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted font-bold uppercase tracking-wider block">Hydration Status</span>
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mt-1">{weeklyReport.hydration_status}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-gray-100 dark:border-gray-800">
                    <span className="text-[10px] text-muted font-bold uppercase tracking-wider block">Exercise / Activity Goal</span>
                    <p className="text-xs text-gray-700 dark:text-gray-300 mt-1">{weeklyReport.activity_recommendation}</p>
                  </div>
                </div>

                {weeklyReport.vet_checklist && weeklyReport.vet_checklist.length > 0 && (
                  <div className="border border-border dark:border-[#253445] rounded-3xl p-5 bg-white dark:bg-gray-800/40">
                    <h5 className="font-extrabold text-sm text-dark dark:text-white mb-3 flex items-center gap-1.5">
                      <CheckSquare className="w-4.5 h-4.5 text-purple" /> Next Week&apos;s Care Focus
                    </h5>
                    <div className="flex flex-col gap-2">
                      {weeklyReport.vet_checklist.map((task, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300">
                          <Heart className="w-3.5 h-3.5 text-red-500 shrink-0" />
                          <span>{task}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <button
                  onClick={handleGenerateReport}
                  className="w-full py-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 text-xs font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Re-analyze Logs
                </button>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
