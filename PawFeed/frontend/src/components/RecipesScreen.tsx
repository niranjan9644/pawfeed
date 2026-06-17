"use client";

import React, { useEffect, useState } from "react";
import { usePetStore } from "@/store/usePetStore";
import api from "@/lib/api";
import { 
  ChefHat, Search, Filter, Sparkles, Clock, Award, 
  ChevronRight, Heart, RefreshCw, X, CheckCircle 
} from "lucide-react";

interface Recipe {
  id: number;
  name: string;
  animal: string;
  age_group: string;
  meal_type: string;
  cook_time: string;
  difficulty: string;
  ingredients: string[];
  steps: string[];
  protein: string | null;
  fiber: string | null;
  fat: string | null;
  calories: number | null;
  benefits: string[];
  frequency: string | null;
  vet_tip: string | null;
  vet_approved: boolean;
  is_custom: boolean;
}

export default function RecipesScreen() {
  const { activePet } = usePetStore();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  
  // Filters
  const [search, setSearch] = useState("");
  const [animalFilter, setAnimalFilter] = useState("All");
  const [difficultyFilter, setDifficultyFilter] = useState("All");
  const [vetApprovedOnly, setVetApprovedOnly] = useState(false);

  // Modal Detail
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});

  const fetchRecipes = async () => {
    setLoading(true);
    try {
      const response = await api.get("/recipes");
      setRecipes(response.data);
    } catch (err) {
      console.error("Failed to load recipes.", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecipes();
  }, []);

  const handleGenerateRecipe = async () => {
    if (!activePet || generating) return;
    setGenerating(true);
    try {
      const response = await api.post(`/recipes/ai-generate?pet_id=${activePet.id}`);
      const newRecipe = response.data;
      
      // Add to list and pop details modal immediately
      setRecipes(prev => [newRecipe, ...prev]);
      setSelectedRecipe(newRecipe);
      setCheckedIngredients({});
    } catch (err) {
      console.error("Failed to generate custom recipe.", err);
      alert("AI recipe generation failed. Check server logs.");
    } finally {
      setGenerating(false);
    }
  };

  const handleOpenRecipe = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setCheckedIngredients({});
  };

  const toggleIngredientCheck = (ing: string) => {
    setCheckedIngredients(prev => ({
      ...prev,
      [ing]: !prev[ing]
    }));
  };

  // Filter Logic
  const filteredRecipes = recipes.filter(r => {
    const matchesSearch = r.name.toLowerCase().includes(search.toLowerCase()) || 
                          r.ingredients.some(i => i.toLowerCase().includes(search.toLowerCase()));
    
    // Animal species match
    let matchesAnimal = true;
    if (animalFilter !== "All") {
      matchesAnimal = r.animal.toLowerCase() === animalFilter.toLowerCase();
    }

    // Difficulty match
    let matchesDiff = true;
    if (difficultyFilter !== "All") {
      matchesDiff = r.difficulty.toLowerCase() === difficultyFilter.toLowerCase();
    }

    // Vet approved match
    const matchesVet = !vetApprovedOnly || r.vet_approved;

    return matchesSearch && matchesAnimal && matchesDiff && matchesVet;
  });

  const petColor = activePet?.color_theme || "#FFD5A8";

  return (
    <div className="flex flex-col gap-6">
      
      {/* HEADER WITH AI GENERATOR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-dark dark:text-white flex items-center gap-2">
            <ChefHat className="w-5 h-5 text-orange" style={{ color: petColor }} /> Homemade Pet Kitchen
          </h3>
          <p className="text-xs text-muted dark:text-gray-400 mt-1">
            Browse vet-approved pet meal formulas or create your own custom AI recipes.
          </p>
        </div>
        
        {activePet && (
          <button
            onClick={handleGenerateRecipe}
            disabled={generating}
            className="flex items-center justify-center gap-1.5 px-5 py-3 bg-orange text-orange-950 font-extrabold text-sm theme-btn shadow-sm cursor-pointer"
            style={{ backgroundColor: petColor }}
          >
            {generating ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" /> Mixing ingredients...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> AI Generate for {activePet.name}
              </>
            )}
          </button>
        )}
      </div>

      {/* FILTER PANEL */}
      <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-4 shadow-sm flex flex-col md:flex-row gap-3">
        
        {/* Search */}
        <div className="flex-1 relative">
          <Search className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search recipes or ingredients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-11 theme-input py-2 text-sm"
          />
        </div>

        {/* Animal species drop */}
        <div className="w-full md:w-40">
          <select
            value={animalFilter}
            onChange={(e) => setAnimalFilter(e.target.value)}
            className="theme-input py-2 text-sm"
          >
            <option value="All">🐶🐱 All Species</option>
            <option value="Dog">Dog</option>
            <option value="Cat">Cat</option>
            <option value="Rabbit">Rabbit</option>
            <option value="Bird">Bird</option>
            <option value="Fish">Fish</option>
          </select>
        </div>

        {/* Difficulty drop */}
        <div className="w-full md:w-36">
          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="theme-input py-2 text-sm"
          >
            <option value="All">🍳 All Skill</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>

        {/* Vet Approved Toggle */}
        <button
          onClick={() => setVetApprovedOnly(!vetApprovedOnly)}
          className={`px-4 py-2 border rounded-2xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            vetApprovedOnly 
              ? "bg-[#DDFAEC] text-[#1A6A4A] border-green-300" 
              : "bg-gray-50/50 border-gray-100 dark:bg-gray-800 dark:border-gray-700 text-gray-600 dark:text-gray-300"
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Vet Approved</span>
        </button>

      </div>

      {/* RECIPES DISPLAY GRID */}
      {loading ? (
        <div className="text-center py-12 text-sm text-muted">Stocking kitchen...</div>
      ) : filteredRecipes.length === 0 ? (
        <div className="text-center py-12 text-sm text-muted bg-white dark:bg-[#1a2535] rounded-3xl border border-border dark:border-[#253445]">
          No matching recipes found in our vault. Try another filter!
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRecipes.map((recipe) => (
            <div
              key={recipe.id}
              onClick={() => handleOpenRecipe(recipe)}
              className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-pill-bg text-pill-color">
                    {recipe.animal} • {recipe.meal_type}
                  </span>
                  
                  {recipe.is_custom && (
                    <span className="text-[10px] bg-orange/20 text-[#8A4A00] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-0.5">
                      ✨ AI Custom
                    </span>
                  )}
                </div>

                <h4 className="font-extrabold text-sm md:text-base text-dark dark:text-white leading-tight">
                  {recipe.name}
                </h4>

                <div className="flex items-center gap-3 text-xs text-muted dark:text-gray-400 mt-3">
                  <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {recipe.cook_time}</span>
                  <span className="flex items-center gap-1"><ChefHat className="w-3.5 h-3.5" /> {recipe.difficulty}</span>
                </div>
              </div>

              <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-50 dark:border-[#202c3d]">
                <span className="text-xs text-muted dark:text-gray-400 font-semibold">
                  {recipe.ingredients.length} ingredients
                </span>
                <ChevronRight className="w-4 h-4 text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* --- DETAILED RECIPE OVERLAY MODAL --- */}
      {selectedRecipe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="w-full max-w-2xl bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl shadow-xl p-6 relative max-h-[90vh] overflow-y-auto">
            
            {/* Close Button */}
            <button
              onClick={() => setSelectedRecipe(null)}
              className="absolute right-4 top-4 p-1.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Recipe Header */}
            <div className="flex flex-wrap items-center gap-2 mb-2 pr-8">
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold uppercase bg-pill-bg text-pill-color">
                {selectedRecipe.animal} • {selectedRecipe.age_group} • {selectedRecipe.meal_type}
              </span>
              {selectedRecipe.vet_approved && (
                <span className="text-xs bg-[#DDFAEC] text-[#1A6A4A] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-0.5">
                  ✓ Vet Approved
                </span>
              )}
            </div>

            <h3 className="text-2xl font-black text-dark dark:text-white font-poppins pr-6">
              {selectedRecipe.name}
            </h3>

            {/* Benefits Row */}
            {selectedRecipe.benefits && selectedRecipe.benefits.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {selectedRecipe.benefits.map((ben, i) => (
                  <span key={i} className="text-[10px] bg-red-50 text-red-700 px-2 py-0.5 rounded-lg border border-red-100 font-bold uppercase">
                    💖 {ben}
                  </span>
                ))}
              </div>
            )}

            {/* Cook Details Info bar */}
            <div className="grid grid-cols-3 gap-2 my-4 bg-gray-50 dark:bg-[#151c27] p-3 rounded-2xl border border-gray-100 dark:border-[#202c3d] text-center text-xs font-bold">
              <div>
                <span className="text-[10px] text-muted block uppercase font-bold tracking-wide">Time</span>
                <span className="text-dark dark:text-gray-200">{selectedRecipe.cook_time}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted block uppercase font-bold tracking-wide">Difficulty</span>
                <span className="text-dark dark:text-gray-200">{selectedRecipe.difficulty}</span>
              </div>
              <div>
                <span className="text-[10px] text-muted block uppercase font-bold tracking-wide">Frequency</span>
                <span className="text-dark dark:text-gray-200">{selectedRecipe.frequency || "Occasional"}</span>
              </div>
            </div>

            {/* Grid for steps & ingredients */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
              
              {/* Ingredients (2/5 size) */}
              <div className="md:col-span-2">
                <h4 className="font-extrabold text-sm text-dark dark:text-white mb-2 uppercase tracking-wide">
                  Ingredients checklist
                </h4>
                <p className="text-[10px] text-muted mb-3">Check off ingredients as you prepare them.</p>
                <div className="flex flex-col gap-2">
                  {selectedRecipe.ingredients.map((ing, i) => {
                    const isChecked = !!checkedIngredients[ing];
                    return (
                      <div
                        key={i}
                        onClick={() => toggleIngredientCheck(ing)}
                        className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all cursor-pointer ${
                          isChecked 
                            ? "bg-green-50/30 dark:bg-green-950/10 border-green-100 opacity-75"
                            : "bg-white dark:bg-[#1a2535] border-gray-100 dark:border-gray-800"
                        }`}
                      >
                        {isChecked ? (
                          <CheckCircle className="w-4.5 h-4.5 text-green-500" />
                        ) : (
                          <div className="w-4.5 h-4.5 rounded-full border-2 border-gray-300 dark:border-gray-600" />
                        )}
                        <span className={`text-xs font-semibold ${isChecked ? "line-through text-gray-400" : "text-dark dark:text-gray-300"}`}>
                          {ing}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Instructions steps (3/5 size) */}
              <div className="md:col-span-3 space-y-4">
                <div>
                  <h4 className="font-extrabold text-sm text-dark dark:text-white mb-3 uppercase tracking-wide">
                    Preparation Steps
                  </h4>
                  <ol className="list-decimal list-inside text-xs space-y-3 leading-relaxed text-gray-700 dark:text-gray-300">
                    {selectedRecipe.steps.map((step, idx) => (
                      <li key={idx} className="pl-1">
                        <span className="font-semibold text-dark dark:text-white">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Nutrition Grid */}
                {selectedRecipe.calories && (
                  <div className="border border-border dark:border-[#253445] rounded-2xl p-4 bg-gray-50/30 dark:bg-[#151c27]">
                    <span className="text-[10px] text-muted uppercase tracking-wider font-extrabold block mb-2">Nutritional Values (Per Serving)</span>
                    <div className="grid grid-cols-4 gap-2 text-center text-[10px] font-bold">
                      <div>
                        <span className="text-muted block font-semibold">Energy</span>
                        <span className="text-dark dark:text-gray-200">{selectedRecipe.calories} kcal</span>
                      </div>
                      <div>
                        <span className="text-muted block font-semibold">Protein</span>
                        <span className="text-dark dark:text-gray-200">{selectedRecipe.protein || "N/A"}</span>
                      </div>
                      <div>
                        <span className="text-muted block font-semibold">Fats</span>
                        <span className="text-dark dark:text-gray-200">{selectedRecipe.fat || "N/A"}</span>
                      </div>
                      <div>
                        <span className="text-muted block font-semibold">Fiber</span>
                        <span className="text-dark dark:text-gray-200">{selectedRecipe.fiber || "N/A"}</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

            </div>

            {/* Vet Tip */}
            {selectedRecipe.vet_tip && (
              <div className="mt-6 p-4 bg-orange/10 rounded-2xl border border-orange/15 text-xs text-orange-950 dark:text-orange-300 leading-relaxed">
                <strong>💡 Vet approved tip:</strong> {selectedRecipe.vet_tip}
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
