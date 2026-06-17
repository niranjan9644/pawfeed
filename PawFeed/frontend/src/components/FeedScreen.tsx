"use client";

import React, { useEffect, useState } from "react";
import { usePetStore } from "@/store/usePetStore";
import api from "@/lib/api";
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  BarChart, Bar, Legend, CartesianGrid 
} from "recharts";
import { 
  Utensils, Droplet, Plus, Trash2, ShieldAlert, Sparkles, 
  Calendar, Award, Activity 
} from "lucide-react";

interface MealLog {
  id: number;
  pet_id: number;
  food_type: string;
  quantity: number | null;
  portion_size: string | null;
  time: string;
  status: string;
  calories: number;
  protein: number;
  fat: number;
  fiber: number;
  carbs: number;
  water_amount: number;
}

interface DailyNutrition {
  calories: number;
  protein: number;
  fat: number;
  fiber: number;
  carbs: number;
  water: number;
  water_goal: number;
  nutrition_score: number;
  insight: string;
}

export default function FeedScreen() {
  const { activePet } = usePetStore();

  const [mounted, setMounted] = useState(false);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [nutrition, setNutrition] = useState<DailyNutrition | null>(null);
  const [weeklyChartData, setWeeklyChartData] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [showLogModal, setShowLogModal] = useState(false);

  // Form Fields
  const [foodType, setFoodType] = useState("");
  const [portionSize, setPortionSize] = useState("");
  const [quantity, setQuantity] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [fat, setFat] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fiber, setFiber] = useState("");
  const [waterAmount, setWaterAmount] = useState("");
  const [isWaterOnly, setIsWaterOnly] = useState(false);

  const getTodayDateStr = () => {
    const today = new Date();
    return today.toISOString().split("T")[0];
  };

  const fetchFeedData = async () => {
    if (!activePet) return;
    setLoading(true);
    try {
      const todayStr = getTodayDateStr();
      
      // 1. Fetch today's meals list
      const mealsRes = await api.get(`/meals?pet_id=${activePet.id}&date=${todayStr}`);
      setMeals(mealsRes.data);

      // 2. Fetch daily nutrition details (including AI insights)
      const nutritionRes = await api.get(`/nutrition/daily?pet_id=${activePet.id}&date=${todayStr}`);
      setNutrition(nutritionRes.data);

      // 3. Fetch weekly aggregates for the chart
      const chartRes = await api.get(`/nutrition/weekly?pet_id=${activePet.id}`);
      setWeeklyChartData(chartRes.data);
    } catch (err) {
      console.error("Failed to load nutrition/feed data.", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setMounted(true);
    if (activePet) {
      fetchFeedData();
    }
  }, [activePet]);

  const handleLogMeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePet) return;
    
    // Validate
    if (!isWaterOnly && !foodType) {
      alert("Please specify food type.");
      return;
    }
    if (isWaterOnly && !waterAmount) {
      alert("Please enter water quantity.");
      return;
    }

    try {
      const payload = {
        pet_id: activePet.id,
        food_type: isWaterOnly ? "Water Intake" : foodType,
        quantity: quantity ? parseFloat(quantity) : null,
        portion_size: portionSize || null,
        calories: calories ? parseFloat(calories) : 0,
        protein: protein ? parseFloat(protein) : 0,
        fat: fat ? parseFloat(fat) : 0,
        carbs: carbs ? parseFloat(carbs) : 0,
        fiber: fiber ? parseFloat(fiber) : 0,
        water_amount: isWaterOnly ? parseFloat(waterAmount) : (waterAmount ? parseFloat(waterAmount) : 0),
        status: "fed"
      };

      const res = await api.post("/meals", payload);
      
      // Reset form
      setFoodType("");
      setPortionSize("");
      setQuantity("");
      setCalories("");
      setProtein("");
      setFat("");
      setCarbs("");
      setFiber("");
      setWaterAmount("");
      setIsWaterOnly(false);
      setShowLogModal(false);

      // Alert if stock deduction triggered a warning
      const lowStockMsg = res.headers["x-low-stock-warning"] || res.data.warning_message;
      if (lowStockMsg) {
        alert(lowStockMsg);
      }

      // Refresh
      fetchFeedData();
    } catch (err) {
      console.error("Failed to log feed.", err);
      alert("Failed to submit feed entry.");
    }
  };

  const handleDeleteMeal = async (id: number) => {
    if (!window.confirm("Are you sure you want to delete this log?")) return;
    try {
      await api.delete(`/meals/${id}`);
      fetchFeedData();
    } catch (err) {
      console.error("Failed to delete meal log.", err);
    }
  };

  // Pre-fill macronutrients for popular options
  const handlePresetSelect = (preset: string) => {
    setIsWaterOnly(false);
    if (preset === "kibble") {
      setFoodType("Premium Dry Kibble");
      setPortionSize("1 cup");
      setQuantity("100");
      setCalories("350");
      setProtein("26");
      setFat("12");
      setCarbs("45");
      setFiber("3.5");
      setWaterAmount("");
    } else if (preset === "canned") {
      setFoodType("Organic Wet Canned Turkey");
      setPortionSize("1 can (85g)");
      setQuantity("85");
      setCalories("95");
      setProtein("9");
      setFat("5");
      setCarbs("1");
      setFiber("0.5");
      setWaterAmount("50"); // wet food contains water
    } else if (preset === "water") {
      setIsWaterOnly(true);
      setFoodType("Water Intake");
      setPortionSize("250ml");
      setWaterAmount("250");
    }
  };

  const petColor = activePet?.color_theme || "#FFD5A8";

  // Calorie and Water ratio calculations
  const waterTarget = nutrition?.water_goal || 500.0;
  const waterCurrent = nutrition?.water || 0;
  const calCurrent = nutrition?.calories || 0;
  const calTarget = activePet ? Math.round((activePet.weight || 10) * 70) : 700; // estimated RER target

  return (
    <div className="flex flex-col gap-6">
      
      {/* NUTRITION METRIC RINGS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Calories Card */}
        <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-muted dark:text-gray-400 uppercase tracking-wide">Daily Calories</span>
            <span className="text-3xl font-black text-dark dark:text-white mt-1">
              {Math.round(calCurrent)} <span className="text-sm font-semibold text-muted">/ {calTarget} kcal</span>
            </span>
            <div className="w-48 bg-gray-100 dark:bg-gray-800 rounded-full h-2.5 mt-3 overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-500" 
                style={{ 
                  backgroundColor: petColor,
                  width: `${Math.min(100, (calCurrent / calTarget) * 100)}%` 
                }}
              />
            </div>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-orange/10 flex items-center justify-center text-3xl">
            🍖
          </div>
        </div>

        {/* Hydration Card */}
        <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-xs font-bold text-muted dark:text-gray-400 uppercase tracking-wide">Daily Hydration</span>
            <span className="text-3xl font-black text-dark dark:text-white mt-1">
              {Math.round(waterCurrent)} <span className="text-sm font-semibold text-muted">/ {Math.round(waterTarget)} ml</span>
            </span>
            <div className="w-48 bg-gray-100 dark:bg-gray-800 rounded-full h-2.5 mt-3 overflow-hidden">
              <div 
                className="bg-blue-500 h-full rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, (waterCurrent / waterTarget) * 100)}%` }}
              />
            </div>
          </div>
          <div className="w-16 h-16 rounded-2xl bg-blue/15 flex items-center justify-center text-3xl">
            💧
          </div>
        </div>

      </div>

      {/* MACRONUTRIENT BAR AND AI INSIGHT */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Macros card */}
        <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm md:col-span-1">
          <h3 className="font-extrabold text-base text-dark dark:text-white mb-4">Macronutrients</h3>
          <div className="flex flex-col gap-3">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Protein</span>
                <span className="font-bold">{nutrition?.protein || 0}g</span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                <div className="bg-[#B5EAD7] h-2 rounded-full" style={{ width: `${Math.min(100, (nutrition?.protein || 0) * 2)}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Fats</span>
                <span className="font-bold">{nutrition?.fat || 0}g</span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                <div className="bg-[#FFCCE0] h-2 rounded-full" style={{ width: `${Math.min(100, (nutrition?.fat || 0) * 3)}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Carbs</span>
                <span className="font-bold">{nutrition?.carbs || 0}g</span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                <div className="bg-[#FFF5B7] h-2 rounded-full" style={{ width: `${Math.min(100, (nutrition?.carbs || 0) * 1.5)}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Fiber</span>
                <span className="font-bold">{nutrition?.fiber || 0}g</span>
              </div>
              <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2">
                <div className="bg-purple/50 h-2 rounded-full" style={{ width: `${Math.min(100, (nutrition?.fiber || 0) * 10)}%` }} />
              </div>
            </div>
          </div>
        </div>

        {/* AI INSIGHT */}
        <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm md:col-span-2 relative overflow-hidden flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-base text-dark dark:text-white flex items-center gap-1.5">
                <Sparkles className="w-5 h-5 text-orange" style={{ color: petColor }} /> AI Daily Nutrition Insight
              </h3>
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted dark:text-gray-400 font-bold">Nutrition Score:</span>
                <span className="px-2 py-0.5 rounded-full font-black text-xs bg-green-100 text-green-800 dark:bg-green-950/20 dark:text-green-300">
                  {nutrition?.nutrition_score || 0}/100
                </span>
              </div>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed italic">
              &ldquo;{nutrition?.insight || "No food or water logged today. Log meals to receive AI nutrition feedback!"}&rdquo;
            </p>
          </div>
          <button 
            onClick={() => setShowLogModal(true)}
            className="w-full mt-4 py-2.5 bg-orange text-orange-950 theme-btn font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{ backgroundColor: petColor }}
          >
            <Plus className="w-4 h-4" /> Log Meal or Water
          </button>
        </div>

      </div>

      {/* RECHARTS WEEKLY TRENDS */}
      <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm">
        <h3 className="font-extrabold text-base text-dark dark:text-white mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue" /> Weekly Consumption Trends
        </h3>
        
        <div className="h-64 w-full">
          {mounted && weeklyChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={petColor} stopOpacity={0.8}/>
                    <stop offset="95%" stopColor={petColor} stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorWater" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E8E8F0" className="dark:stroke-gray-800" />
                <XAxis dataKey="day" stroke="#8A8A9A" fontSize={11} tickLine={false} />
                <YAxis yAxisId="left" stroke="#8A8A9A" fontSize={11} tickLine={false} label={{ value: 'kcal', angle: -90, position: 'insideLeft', style: { textAnchor: 'middle', fill: '#8A8A9A' } }} />
                <YAxis yAxisId="right" orientation="right" stroke="#8A8A9A" fontSize={11} tickLine={false} label={{ value: 'ml', angle: 90, position: 'insideRight', style: { textAnchor: 'middle', fill: '#8A8A9A' } }} />
                <Tooltip contentStyle={{ borderRadius: 14, border: "1px solid #E8E8F0" }} />
                <Legend iconType="circle" />
                <Area yAxisId="left" type="monotone" dataKey="calories" name="Calories (kcal)" stroke={petColor} fillOpacity={1} fill="url(#colorCal)" strokeWidth={2} />
                <Area yAxisId="right" type="monotone" dataKey="water" name="Water (ml)" stroke="#3b82f6" fillOpacity={1} fill="url(#colorWater)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-sm text-muted">
              Loading chart...
            </div>
          )}
        </div>
      </div>

      {/* TODAY'S LOGGED MEALS */}
      <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm">
        <h3 className="font-extrabold text-base text-dark dark:text-white mb-4">
          Today&apos;s Logs
        </h3>
        
        {meals.length === 0 ? (
          <div className="text-center py-6 text-sm text-muted">
            No meals or water logs recorded today.
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {meals.map((m) => (
              <div 
                key={m.id}
                className="flex items-center justify-between p-3.5 rounded-2xl bg-gray-50/50 dark:bg-[#151c27] border border-gray-100 dark:border-[#202c3d]"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
                    m.water_amount > 0 ? "bg-blue/10 text-blue" : "bg-orange/10 text-orange-800"
                  }`}>
                    {m.water_amount > 0 ? "💧" : "🍖"}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-dark dark:text-white">
                      {m.food_type}
                    </h4>
                    <p className="text-xs text-muted dark:text-gray-400 mt-0.5">
                      {m.portion_size || `${m.quantity || 0}g`} • {new Date(m.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="font-extrabold text-sm block text-dark dark:text-white">
                      {m.water_amount > 0 ? `${m.water_amount}ml` : `${m.calories} kcal`}
                    </span>
                    {m.protein > 0 && (
                      <span className="text-[10px] text-muted font-semibold">
                        P: {m.protein}g • F: {m.fat}g • C: {m.carbs}g
                      </span>
                    )}
                  </div>
                  <button 
                    onClick={() => handleDeleteMeal(m.id)}
                    className="w-8 h-8 rounded-full hover:bg-red-50 hover:text-red-600 text-gray-400 flex items-center justify-center cursor-pointer transition-all"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* --- LOG MEAL / WATER MODAL --- */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl shadow-xl p-6 relative">
            <h3 className="text-xl font-black text-dark dark:text-white mb-4">
              Log Meal / Hydration
            </h3>

            {/* Presets Row */}
            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={() => handlePresetSelect("kibble")}
                className="flex-1 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-bold rounded-xl"
              >
                🍖 Kibble
              </button>
              <button
                type="button"
                onClick={() => handlePresetSelect("canned")}
                className="flex-1 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-bold rounded-xl"
              >
                🥫 Can Wet
              </button>
              <button
                type="button"
                onClick={() => handlePresetSelect("water")}
                className="flex-1 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-bold rounded-xl"
              >
                💧 Water
              </button>
            </div>

            <form onSubmit={handleLogMeal} className="flex flex-col gap-3">
              {/* Type Switch */}
              <div className="flex gap-2 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl mb-2">
                <button
                  type="button"
                  onClick={() => setIsWaterOnly(false)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    !isWaterOnly ? "bg-white dark:bg-gray-700 text-dark dark:text-white shadow-xs" : "text-gray-500"
                  }`}
                >
                  Food Meal
                </button>
                <button
                  type="button"
                  onClick={() => setIsWaterOnly(true)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    isWaterOnly ? "bg-white dark:bg-gray-700 text-dark dark:text-white shadow-xs" : "text-gray-500"
                  }`}
                >
                  Water Hydration
                </button>
              </div>

              {!isWaterOnly ? (
                <>
                  <div>
                    <label>Food Item Name *</label>
                    <input
                      type="text"
                      value={foodType}
                      onChange={(e) => setFoodType(e.target.value)}
                      placeholder="e.g. Royal Canin Puppy Kibble"
                      className="theme-input text-sm py-2"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label>Quantity (grams)</label>
                      <input
                        type="number"
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        placeholder="e.g. 150"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                    <div>
                      <label>Portion (label)</label>
                      <input
                        type="text"
                        value={portionSize}
                        onChange={(e) => setPortionSize(e.target.value)}
                        placeholder="e.g. 1.5 cups"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label>Calories (kcal)</label>
                      <input
                        type="number"
                        value={calories}
                        onChange={(e) => setCalories(e.target.value)}
                        placeholder="e.g. 240"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                    <div>
                      <label>Water Content (ml)</label>
                      <input
                        type="number"
                        value={waterAmount}
                        onChange={(e) => setWaterAmount(e.target.value)}
                        placeholder="e.g. 30"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                  </div>

                  {/* Macros Row */}
                  <div className="grid grid-cols-4 gap-2">
                    <div>
                      <label>Prot (g)</label>
                      <input
                        type="number"
                        value={protein}
                        onChange={(e) => setProtein(e.target.value)}
                        placeholder="18"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                    <div>
                      <label>Fat (g)</label>
                      <input
                        type="number"
                        value={fat}
                        onChange={(e) => setFat(e.target.value)}
                        placeholder="8"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                    <div>
                      <label>Carb (g)</label>
                      <input
                        type="number"
                        value={carbs}
                        onChange={(e) => setCarbs(e.target.value)}
                        placeholder="35"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                    <div>
                      <label>Fib (g)</label>
                      <input
                        type="number"
                        value={fiber}
                        onChange={(e) => setFiber(e.target.value)}
                        placeholder="2"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <label>Water Refilled (ml) *</label>
                  <input
                    type="number"
                    value={waterAmount}
                    onChange={(e) => setWaterAmount(e.target.value)}
                    placeholder="e.g. 250"
                    className="theme-input text-sm py-2"
                    required
                  />
                </div>
              )}

              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setShowLogModal(false)}
                  className="w-1/3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 theme-btn py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-2/3 text-orange-950 theme-btn py-2 text-sm font-extrabold"
                  style={{ backgroundColor: petColor }}
                >
                  Log Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
