"use client";

import React, { useEffect, useState } from "react";
import { usePetStore } from "@/store/usePetStore";
import api, { API_URL } from "@/lib/api";
import { 
  Package, DollarSign, BookOpen, Plus, Trash2, AlertTriangle, 
  Check, Edit, Calendar, User, Smile, Image as ImageIcon, Camera 
} from "lucide-react";

interface StockItem {
  id: number;
  pet_id: number;
  name: string;
  type: string;
  quantity: number;
  unit: string;
  low_stock_threshold: number;
  portion_decrement: number;
}

interface Expense {
  id: number;
  pet_id: number;
  category: string;
  amount: number;
  date: string;
  description: string | null;
}

interface JournalEntry {
  id: number;
  pet_id: number;
  title: string;
  notes: string;
  mood: string;
  date: string;
  photo_url: string | null;
}

export default function MoreScreen() {
  const { activePet } = usePetStore();

  const [subTab, setSubTab] = useState<"stock" | "expenses" | "journal">("stock");
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);

  // Lists State
  const [stock, setStock] = useState<StockItem[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);

  // Form Fields - Stock
  const [stockName, setStockName] = useState("");
  const [stockType, setStockType] = useState("Food");
  const [stockQty, setStockQty] = useState("");
  const [stockUnit, setStockUnit] = useState("g");
  const [stockThreshold, setStockThreshold] = useState("");
  const [stockDecrement, setStockDecrement] = useState("");

  // Form Fields - Expense
  const [expCategory, setExpCategory] = useState("Food");
  const [expAmount, setExpAmount] = useState("");
  const [expDate, setExpDate] = useState("");
  const [expDesc, setExpDesc] = useState("");

  // Form Fields - Journal
  const [jTitle, setJTitle] = useState("");
  const [jNotes, setJNotes] = useState("");
  const [jMood, setJMood] = useState("🙂 Normal");
  const [jDate, setJDate] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);

  const fetchData = async () => {
    if (!activePet) return;
    setLoading(true);
    try {
      if (subTab === "stock") {
        const res = await api.get(`/stock?pet_id=${activePet.id}`);
        setStock(res.data);
      } else if (subTab === "expenses") {
        const res = await api.get(`/expenses?pet_id=${activePet.id}`);
        setExpenses(res.data);
      } else if (subTab === "journal") {
        const res = await api.get(`/journal?pet_id=${activePet.id}`);
        setJournal(res.data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activePet) {
      fetchData();
    }
  }, [activePet, subTab]);

  // Form Submission
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePet) return;

    try {
      if (subTab === "stock") {
        await api.post("/stock", {
          pet_id: activePet.id,
          name: stockName,
          type: stockType,
          quantity: parseFloat(stockQty),
          unit: stockUnit || "g",
          low_stock_threshold: stockThreshold ? parseFloat(stockThreshold) : 0,
          portion_decrement: stockDecrement ? parseFloat(stockDecrement) : 0
        });
        setStockName(""); setStockQty(""); setStockThreshold(""); setStockDecrement("");
      } else if (subTab === "expenses") {
        await api.post("/expenses", {
          pet_id: activePet.id,
          category: expCategory,
          amount: parseFloat(expAmount),
          date: expDate || new Date().toISOString().split("T")[0],
          description: expDesc || null
        });
        setExpAmount(""); setExpDate(""); setExpDesc("");
      } else if (subTab === "journal") {
        // Create journal entry first
        const jRes = await api.post("/journal", {
          pet_id: activePet.id,
          title: jTitle,
          notes: jNotes,
          mood: jMood,
          date: jDate || new Date().toISOString().split("T")[0],
          photo_url: null
        });

        const newJournal = jRes.data;

        // Upload photo if file exists
        if (uploadFile) {
          const formData = new FormData();
          formData.append("file", uploadFile);
          await api.post(`/journal/${newJournal.id}/photo`, formData, {
            headers: { "Content-Type": "multipart/form-data" }
          });
        }

        setJTitle(""); setJNotes(""); setJMood("🙂 Normal"); setJDate(""); setUploadFile(null);
      }
      setShowAddModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Error adding entry.");
    }
  };

  // Stock Portion decrement trigger
  const handleUsePortion = async (item: StockItem) => {
    try {
      const res = await api.post(`/stock/${item.id}/use`);
      
      // Update local state
      setStock(prev => prev.map(s => s.id === item.id ? { ...s, quantity: res.data.remaining_quantity } : s));
      
      if (res.data.low_stock_warning) {
        alert(`⚠️ Low Stock Alert: Only ${res.data.remaining_quantity}${item.unit} remaining of ${item.name}!`);
      } else {
        alert(res.data.message);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteItem = async (id: number) => {
    if (!window.confirm("Permanently delete this item?")) return;
    try {
      if (subTab === "stock") {
        await api.delete(`/stock/${id}`);
      } else if (subTab === "expenses") {
        await api.delete(`/expenses/${id}`);
      } else if (subTab === "journal") {
        await api.delete(`/journal/${id}`);
      }
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const petColor = activePet?.color_theme || "#FFD5A8";

  // Expense Aggregation
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      
      {/* SUB-TABS SELECTOR */}
      <div className="flex bg-white dark:bg-[#1a2535] p-1.5 rounded-2xl border border-border dark:border-[#253445] shadow-xs">
        {[
          { key: "stock", label: "Stock Tracker", icon: Package },
          { key: "expenses", label: "Expenses", icon: DollarSign },
          { key: "journal", label: "Pet Journal", icon: BookOpen },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = subTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setSubTab(tab.key as any)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs md:text-sm transition-all cursor-pointer ${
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

      {/* HEADER & ADD ENTRY BUTTON */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-black text-dark dark:text-white capitalize">
            {subTab === "stock" ? "Food & Meds Stock" : subTab === "expenses" ? "Expense logs" : "Pet diary journal"}
          </h3>
          <p className="text-xs text-muted dark:text-gray-400 mt-1">
            {subTab === "stock" 
              ? "Track remainder food bag weights and pill quantities." 
              : subTab === "expenses" 
              ? "Keep a record of pet food subscription costs and vet bills."
              : "Capture moods, memorable moments, and growth stages."}
          </p>
        </div>
        
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-orange text-orange-950 font-extrabold text-xs theme-btn shadow-xs cursor-pointer"
          style={{ backgroundColor: petColor }}
        >
          <Plus className="w-4 h-4" /> Add Entry
        </button>
      </div>

      {/* EXPENSE RUNNING TOTAL SUM */}
      {subTab === "expenses" && expenses.length > 0 && (
        <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs text-muted font-bold uppercase tracking-wide">Total Logged Expenditures</span>
            <h4 className="text-3xl font-black text-dark dark:text-white mt-1">
              ${totalExpenses.toFixed(2)}
            </h4>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-green-100 text-green-700 flex items-center justify-center text-xl font-bold">
            💰
          </div>
        </div>
      )}

      {/* LIST CONTENT */}
      {loading ? (
        <div className="text-center py-12 text-sm text-muted">Reading data...</div>
      ) : (
        <div className="flex flex-col gap-4">
          
          {/* RENDER INVENTORY STOCK ITEMS */}
          {subTab === "stock" && (
            stock.length === 0 ? (
              <div className="text-center py-12 text-sm text-muted bg-white dark:bg-[#1a2535] rounded-3xl border border-border dark:border-[#253445]">
                No inventory stocks loaded. Click &quot;Add Entry&quot; to log.
              </div>
            ) : (
              stock.map((item) => {
                const isLow = item.quantity <= item.low_stock_threshold;
                return (
                  <div 
                    key={item.id}
                    className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
                        isLow ? "bg-red-100 text-red-700 animate-pulse" : "bg-pill-bg text-pill-color"
                      }`}>
                        {item.type === "Medicine" ? "💊" : "👜"}
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-dark dark:text-white flex items-center gap-2">
                          {item.name}
                          {isLow && (
                            <span className="text-[9px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider flex items-center gap-0.5">
                              <AlertTriangle className="w-3 h-3" /> Low Stock
                            </span>
                          )}
                        </h4>
                        <p className="text-xs text-muted dark:text-gray-400 mt-1">
                          Current quantity: <span className="font-bold text-dark dark:text-gray-200">{item.quantity}{item.unit}</span> (Threshold: {item.low_stock_threshold}{item.unit})
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2 self-end sm:self-auto">
                      {item.portion_decrement > 0 && (
                        <button
                          onClick={() => handleUsePortion(item)}
                          className="px-3 py-1.5 bg-pill-bg text-pill-color hover:opacity-85 font-bold text-xs rounded-xl flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Use Portion ({item.portion_decrement}{item.unit})
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-2 rounded-xl hover:bg-red-50 text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )
          )}

          {/* RENDER EXPENSE ITEMS */}
          {subTab === "expenses" && (
            expenses.length === 0 ? (
              <div className="text-center py-12 text-sm text-muted bg-white dark:bg-[#1a2535] rounded-3xl border border-border dark:border-[#253445]">
                No logged expenses.
              </div>
            ) : (
              expenses.map((e) => (
                <div 
                  key={e.id}
                  className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl p-4 shadow-sm flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-50 text-green-700 flex items-center justify-center text-lg font-bold">
                      $
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-dark dark:text-white">
                        {e.description || e.category}
                      </h4>
                      <p className="text-xs text-muted dark:text-gray-400 mt-1 flex items-center gap-2">
                        <span className="font-semibold text-gray-600 dark:text-gray-300">{e.category}</span>
                        <span>• {e.date}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-black text-sm text-dark dark:text-white">
                      -${e.amount.toFixed(2)}
                    </span>
                    <button
                      onClick={() => handleDeleteItem(e.id)}
                      className="p-1.5 rounded-xl hover:bg-red-50 text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )
          )}

          {/* RENDER JOURNAL DIARY LOGS */}
          {subTab === "journal" && (
            journal.length === 0 ? (
              <div className="text-center py-12 text-sm text-muted bg-white dark:bg-[#1a2535] rounded-3xl border border-border dark:border-[#253445]">
                Diary is empty. Record your first pet moment!
              </div>
            ) : (
              journal.map((j) => (
                <div 
                  key={j.id}
                  className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl p-4 shadow-sm flex flex-col gap-3"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs bg-purple/15 text-purple-950 dark:text-purple-300 px-2 py-0.5 rounded-full font-extrabold">
                        {j.mood}
                      </span>
                      <span className="text-[10px] text-muted dark:text-gray-400 font-bold uppercase tracking-wider flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> {j.date}
                      </span>
                    </div>
                    
                    <button
                      onClick={() => handleDeleteItem(j.id)}
                      className="p-1 rounded-xl text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <h4 className="font-black text-base text-dark dark:text-white">
                      {j.title}
                    </h4>
                    <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mt-1.5">
                      {j.notes}
                    </p>
                  </div>

                  {/* Photo attach rendering */}
                  {j.photo_url && (
                    <div className="mt-2 w-full max-h-48 rounded-xl overflow-hidden border border-gray-100 dark:border-gray-800">
                      {/* Standard image serving from uploads folder */}
                      <img 
                        src={j.photo_url.startsWith("/") ? `${API_URL}${j.photo_url}` : j.photo_url} 
                        alt="journal moments"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>
              ))
            )
          )}

        </div>
      )}

      {/* --- ADD MORE RECORDS MODAL DIALOG --- */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl shadow-xl p-6 relative">
            <h3 className="text-xl font-black text-dark dark:text-white mb-4">
              Add {subTab === "stock" ? "Inventory Item" : subTab === "expenses" ? "Expense record" : "Journal moment"}
            </h3>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-3">
              
              {/* STOCK FORM */}
              {subTab === "stock" && (
                <>
                  <div>
                    <label>Item / Feed Name *</label>
                    <input
                      type="text"
                      value={stockName}
                      onChange={(e) => setStockName(e.target.value)}
                      placeholder="e.g. Purina Salmon Bag"
                      className="theme-input text-sm py-2"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label>Category Type</label>
                      <select
                        value={stockType}
                        onChange={(e) => setStockType(e.target.value)}
                        className="theme-input text-sm py-2"
                      >
                        <option value="Food">Food / Kibble</option>
                        <option value="Medicine">Medicine / Pills</option>
                        <option value="Treats">Treats / Chews</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label>Measurement Unit</label>
                      <select
                        value={stockUnit}
                        onChange={(e) => setStockUnit(e.target.value)}
                        className="theme-input text-sm py-2"
                      >
                        <option value="g">grams (g)</option>
                        <option value="kg">kilograms (kg)</option>
                        <option value="pieces">pieces / pills</option>
                        <option value="ml">milliliters (ml)</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label>Current Quantity *</label>
                    <input
                      type="number"
                      step="0.1"
                      value={stockQty}
                      onChange={(e) => setStockQty(e.target.value)}
                      placeholder="e.g. 1500"
                      className="theme-input text-sm py-2"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label>Low Threshold</label>
                      <input
                        type="number"
                        step="0.1"
                        value={stockThreshold}
                        onChange={(e) => setStockThreshold(e.target.value)}
                        placeholder="e.g. 300"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                    <div>
                      <label>Use decrement qty</label>
                      <input
                        type="number"
                        step="0.1"
                        value={stockDecrement}
                        onChange={(e) => setStockDecrement(e.target.value)}
                        placeholder="e.g. 150"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* EXPENSES FORM */}
              {subTab === "expenses" && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label>Category *</label>
                      <select
                        value={expCategory}
                        onChange={(e) => setExpCategory(e.target.value)}
                        className="theme-input text-sm py-2"
                      >
                        <option value="Food">Food / Subscription</option>
                        <option value="Medical">Vet Visit / Bills</option>
                        <option value="Grooming">Grooming / Wash</option>
                        <option value="Toys">Toys / Accessories</option>
                        <option value="Medications">Medications / Pharmacy</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label>Expense Date</label>
                      <input
                        type="date"
                        value={expDate}
                        onChange={(e) => setExpDate(e.target.value)}
                        className="theme-input text-sm py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label>Amount Spent ($USD) *</label>
                    <input
                      type="number"
                      step="0.01"
                      value={expAmount}
                      onChange={(e) => setExpAmount(e.target.value)}
                      placeholder="e.g. 45.99"
                      className="theme-input text-sm py-2"
                      required
                    />
                  </div>
                  <div>
                    <label>Description Details</label>
                    <input
                      type="text"
                      value={expDesc}
                      onChange={(e) => setExpDesc(e.target.value)}
                      placeholder="e.g. Monthly dry food subscription bag"
                      className="theme-input text-sm py-2"
                    />
                  </div>
                </>
              )}

              {/* JOURNAL DIARY FORM */}
              {subTab === "journal" && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label>Mood Badge</label>
                      <select
                        value={jMood}
                        onChange={(e) => setJMood(e.target.value)}
                        className="theme-input text-sm py-2"
                      >
                        <option value="🙂 Normal">🙂 Normal</option>
                        <option value="🤩 Excited">🤩 Excited</option>
                        <option value="😴 Tired">😴 Tired</option>
                        <option value="😤 Grumpy">😤 Grumpy</option>
                        <option value="🤒 Sick">🤒 Sick</option>
                      </select>
                    </div>
                    <div>
                      <label>Journal Date</label>
                      <input
                        type="date"
                        value={jDate}
                        onChange={(e) => setJDate(e.target.value)}
                        className="theme-input text-sm py-2"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <label>Title *</label>
                    <input
                      type="text"
                      value={jTitle}
                      onChange={(e) => setJTitle(e.target.value)}
                      placeholder="e.g. Bruno played in the mud today!"
                      className="theme-input text-sm py-2"
                      required
                    />
                  </div>

                  <div>
                    <label>Diary Note Notes *</label>
                    <textarea
                      value={jNotes}
                      onChange={(e) => setJNotes(e.target.value)}
                      placeholder="Write details of your pet's day..."
                      className="theme-input text-sm"
                      rows={3}
                      required
                    />
                  </div>

                  {/* Photo file selection */}
                  <div>
                    <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-1">Attach Photo Moment</label>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1 px-3 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 rounded-xl text-xs font-bold cursor-pointer transition-all">
                        <Camera className="w-4 h-4 text-gray-500" />
                        <span>{uploadFile ? "Change Image" : "Select Photo"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setUploadFile(e.target.files[0]);
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                      {uploadFile && (
                        <span className="text-[10px] text-green-600 font-bold truncate max-w-[180px]">
                          ✓ Selected: {uploadFile.name}
                        </span>
                      )}
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="w-1/3 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 theme-btn py-2 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-2/3 text-orange-950 theme-btn py-2 text-sm font-extrabold"
                  style={{ backgroundColor: petColor }}
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
