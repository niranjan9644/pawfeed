"use client";

import React, { useEffect, useState } from "react";
import { usePetStore } from "@/store/usePetStore";
import api from "@/lib/api";
import { 
  Shield, Pill, Stethoscope, Plus, Trash2, CheckCircle2, 
  Calendar, Clock, Clipboard, FileText, User 
} from "lucide-react";

interface Vaccine {
  id: number;
  pet_id: number;
  name: string;
  administered_date: string | null;
  due_date: string;
  status: string; // "Administered", "Pending"
  notes: string | null;
}

interface Medication {
  id: number;
  pet_id: number;
  name: string;
  dosage: string;
  frequency: string;
  start_date: string;
  end_date: string | null;
  last_administered: string | null;
  notes: string | null;
}

interface VetVisit {
  id: number;
  pet_id: number;
  clinic_name: string;
  visit_date: string;
  vet_name: string | null;
  purpose: string;
  diagnosis: string | null;
  notes: string | null;
  prescriptions: string | null;
}

export default function HealthScreen() {
  const { activePet } = usePetStore();

  const [activeSubTab, setActiveSubTab] = useState<"vaccines" | "medications" | "visits">("vaccines");
  const [vaccines, setVaccines] = useState<Vaccine[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [visits, setVisits] = useState<VetVisit[]>([]);
  
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form Fields - Vaccine
  const [vaxName, setVaxName] = useState("");
  const [vaxDueDate, setVaxDueDate] = useState("");
  const [vaxAdminDate, setVaxAdminDate] = useState("");
  const [vaxNotes, setVaxNotes] = useState("");

  // Form Fields - Medication
  const [medName, setMedName] = useState("");
  const [medDosage, setMedDosage] = useState("");
  const [medFrequency, setMedFrequency] = useState("Daily");
  const [medStartDate, setMedStartDate] = useState("");
  const [medEndDate, setMedEndDate] = useState("");
  const [medNotes, setMedNotes] = useState("");

  // Form Fields - Vet Visit
  const [visitClinic, setVisitClinic] = useState("");
  const [visitDate, setVisitDate] = useState("");
  const [visitVetName, setVisitVetName] = useState("");
  const [visitPurpose, setVisitPurpose] = useState("");
  const [visitDiagnosis, setVisitDiagnosis] = useState("");
  const [visitNotes, setVisitNotes] = useState("");
  const [visitPrescriptions, setVisitPrescriptions] = useState("");

  const fetchData = async () => {
    if (!activePet) return;
    setLoading(true);
    try {
      if (activeSubTab === "vaccines") {
        const res = await api.get(`/health/vaccines?pet_id=${activePet.id}`);
        setVaccines(res.data);
      } else if (activeSubTab === "medications") {
        const res = await api.get(`/health/medications?pet_id=${activePet.id}`);
        setMedications(res.data);
      } else if (activeSubTab === "visits") {
        const res = await api.get(`/health/visits?pet_id=${activePet.id}`);
        setVisits(res.data);
      }
    } catch (err) {
      console.error("Failed to fetch health data.", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activePet) {
      fetchData();
    }
  }, [activePet, activeSubTab]);

  // Submit operations
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePet) return;

    try {
      if (activeSubTab === "vaccines") {
        await api.post("/health/vaccines", {
          pet_id: activePet.id,
          name: vaxName,
          due_date: vaxDueDate,
          administered_date: vaxAdminDate || null,
          status: vaxAdminDate ? "Administered" : "Pending",
          notes: vaxNotes || null
        });
        setVaxName(""); setVaxDueDate(""); setVaxAdminDate(""); setVaxNotes("");
      } else if (activeSubTab === "medications") {
        await api.post("/health/medications", {
          pet_id: activePet.id,
          name: medName,
          dosage: medDosage,
          frequency: medFrequency,
          start_date: medStartDate,
          end_date: medEndDate || null,
          notes: medNotes || null
        });
        setMedName(""); setMedDosage(""); setMedFrequency("Daily"); setMedStartDate(""); setMedEndDate(""); setMedNotes("");
      } else if (activeSubTab === "visits") {
        await api.post("/health/visits", {
          pet_id: activePet.id,
          clinic_name: visitClinic,
          visit_date: visitDate,
          vet_name: visitVetName || null,
          purpose: visitPurpose,
          diagnosis: visitDiagnosis || null,
          notes: visitNotes || null,
          prescriptions: visitPrescriptions || null
        });
        setVisitClinic(""); setVisitDate(""); setVisitVetName(""); setVisitPurpose(""); setVisitDiagnosis(""); setVisitNotes(""); setVisitPrescriptions("");
      }
      setShowAddModal(false);
      fetchData();
    } catch (err) {
      console.error("Failed to add health item.", err);
      alert("Error logging record.");
    }
  };

  // Toggle vaccine completion status
  const handleAdministerVaccine = async (id: number) => {
    try {
      const todayStr = new Date().toISOString().split("T")[0];
      await api.put(`/health/vaccines/${id}?status=Administered&administered_date=${todayStr}`);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  // Record medication dosage
  const handleTakeMedication = async (id: number) => {
    try {
      await api.post(`/health/medications/${id}/take`);
      fetchData();
      alert("Medication dosage logged successfully!");
    } catch (err) {
      console.error(err);
    }
  };

  // Delete records
  const handleDeleteItem = async (id: number) => {
    if (!window.confirm("Delete this medical record permanently?")) return;
    try {
      await api.delete(`/health/${activeSubTab}/${id}`);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const petColor = activePet?.color_theme || "#FFD5A8";

  return (
    <div className="flex flex-col gap-6">
      
      {/* HEALTH TAB SWITCHER */}
      <div className="flex bg-white dark:bg-[#1a2535] p-1.5 rounded-2xl border border-border dark:border-[#253445] shadow-xs">
        {[
          { key: "vaccines", label: "Vaccines", icon: Shield },
          { key: "medications", label: "Medications", icon: Pill },
          { key: "visits", label: "Vet Visits", icon: Stethoscope },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSubTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveSubTab(tab.key as any)}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs md:text-sm transition-all cursor-pointer ${
                isActive 
                  ? "text-orange-950 font-extrabold shadow-sm scale-[1.02]" 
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

      {/* TOP HEADER INFO & ACTION */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-black text-dark dark:text-white capitalize">
            {activeSubTab === "visits" ? "Veterinary Visits" : activeSubTab}
          </h3>
          <p className="text-xs text-muted dark:text-gray-400 mt-1">
            Keep track of health history and set due date notifications.
          </p>
        </div>
        
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-orange text-orange-950 font-extrabold text-xs theme-btn shadow-xs cursor-pointer"
          style={{ backgroundColor: petColor }}
        >
          <Plus className="w-4 h-4" /> Add Record
        </button>
      </div>

      {/* RENDER LISTS */}
      {loading ? (
        <div className="text-center py-12 text-sm text-muted">Loading records...</div>
      ) : (
        <div className="flex flex-col gap-4">
          
          {/* VACCINES LIST */}
          {activeSubTab === "vaccines" && (
            vaccines.length === 0 ? (
              <div className="text-center py-12 text-sm text-muted bg-white dark:bg-[#1a2535] rounded-3xl border border-border dark:border-[#253445]">
                No vaccine logs recorded.
              </div>
            ) : (
              vaccines.map((v) => (
                <div 
                  key={v.id}
                  className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl p-4 shadow-sm flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
                      v.status === "Administered" ? "bg-green-100 dark:bg-green-950/20 text-green-700" : "bg-red-100 dark:bg-red-950/20 text-red-700"
                    }`}>
                      🛡️
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-dark dark:text-white flex items-center gap-2">
                        {v.name}
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide ${
                          v.status === "Administered"
                            ? "bg-green-100 dark:bg-green-950/30 text-green-700 dark:text-green-300"
                            : "bg-red-100 dark:bg-red-950/30 text-red-700 dark:text-red-300"
                        }`}>
                          {v.status}
                        </span>
                      </h4>
                      <p className="text-xs text-muted dark:text-gray-400 mt-1">
                        {v.status === "Administered" 
                          ? `Given on: ${v.administered_date}` 
                          : `Next Due: ${v.due_date}`}
                      </p>
                      {v.notes && <p className="text-xs text-gray-500 italic mt-1">&ldquo;{v.notes}&rdquo;</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {v.status !== "Administered" && (
                      <button
                        onClick={() => handleAdministerVaccine(v.id)}
                        className="p-1.5 rounded-xl hover:bg-green-50 dark:hover:bg-green-950/20 text-green-600 cursor-pointer"
                        title="Mark Administered"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </button>
                    )}
                    <button
                      onClick={() => handleDeleteItem(v.id)}
                      className="p-1.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )
          )}

          {/* MEDICATIONS LIST */}
          {activeSubTab === "medications" && (
            medications.length === 0 ? (
              <div className="text-center py-12 text-sm text-muted bg-white dark:bg-[#1a2535] rounded-3xl border border-border dark:border-[#253445]">
                No medication logs recorded.
              </div>
            ) : (
              medications.map((m) => (
                <div 
                  key={m.id}
                  className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl p-4 shadow-sm flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-orange/10 flex items-center justify-center text-lg">
                      💊
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-dark dark:text-white">
                        {m.name} <span className="text-xs font-normal text-muted">({m.dosage})</span>
                      </h4>
                      <p className="text-xs text-muted dark:text-gray-400 mt-1 flex items-center gap-2.5">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {m.frequency}</span>
                        <span>Start: {m.start_date}</span>
                      </p>
                      <p className="text-[10px] text-purple dark:text-purple-300 font-bold mt-1">
                        Last Taken: {m.last_administered ? new Date(m.last_administered).toLocaleString() : "Never"}
                      </p>
                      {m.notes && <p className="text-xs text-gray-500 italic mt-1">&ldquo;{m.notes}&rdquo;</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleTakeMedication(m.id)}
                      className="px-2.5 py-1 bg-pill-bg text-pill-color font-bold text-xs rounded-xl hover:opacity-85 cursor-pointer"
                    >
                      Take Dose
                    </button>
                    <button
                      onClick={() => handleDeleteItem(m.id)}
                      className="p-1.5 rounded-xl hover:bg-red-50 dark:hover:bg-red-950/20 text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )
          )}

          {/* VET VISITS TIMELINE */}
          {activeSubTab === "visits" && (
            visits.length === 0 ? (
              <div className="text-center py-12 text-sm text-muted bg-white dark:bg-[#1a2535] rounded-3xl border border-border dark:border-[#253445]">
                No veterinary visits logged.
              </div>
            ) : (
              <div className="relative border-l-2 border-gray-100 dark:border-gray-800 pl-4 ml-3 flex flex-col gap-5">
                {visits.map((v) => (
                  <div key={v.id} className="relative">
                    {/* timeline node */}
                    <div 
                      className="absolute -left-[25px] top-1.5 w-4 h-4 rounded-full border-2 border-white dark:border-gray-900"
                      style={{ backgroundColor: petColor }}
                    />
                    
                    <div className="bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-2xl p-4 shadow-sm">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] text-muted dark:text-gray-400 font-extrabold uppercase flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {v.visit_date}
                          </span>
                          <h4 className="font-extrabold text-base text-dark dark:text-white mt-1">
                            {v.purpose}
                          </h4>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 flex items-center gap-2">
                            <span className="font-semibold text-dark dark:text-gray-200">{v.clinic_name}</span>
                            {v.vet_name && <span className="flex items-center gap-0.5 text-muted"><User className="w-3 h-3" /> Dr. {v.vet_name}</span>}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteItem(v.id)}
                          className="p-1 rounded-xl text-gray-400 hover:text-red-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      
                      {/* Diagnostic logs */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 pt-3 border-t border-gray-50 dark:border-[#202c3d]">
                        {v.diagnosis && (
                          <div className="text-xs">
                            <span className="font-bold text-dark dark:text-gray-200 flex items-center gap-1"><Clipboard className="w-3.5 h-3.5 text-red-500" /> Diagnosis:</span>
                            <p className="text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">{v.diagnosis}</p>
                          </div>
                        )}
                        {v.prescriptions && (
                          <div className="text-xs">
                            <span className="font-bold text-dark dark:text-gray-200 flex items-center gap-1"><FileText className="w-3.5 h-3.5 text-blue" /> Prescriptions:</span>
                            <p className="text-gray-600 dark:text-gray-400 mt-1 leading-relaxed">{v.prescriptions}</p>
                          </div>
                        )}
                      </div>
                      {v.notes && (
                        <div className="text-xs mt-3 bg-gray-50 dark:bg-gray-800/40 p-2.5 rounded-xl text-gray-500 italic">
                          &ldquo;{v.notes}&rdquo;
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

        </div>
      )}

      {/* --- ADD RECORD DIALOG MODAL --- */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-fadeIn">
          <div className="w-full max-w-md bg-white dark:bg-[#1a2535] border border-border dark:border-[#253445] rounded-3xl shadow-xl p-6 relative max-h-[85vh] overflow-y-auto">
            <h3 className="text-xl font-black text-dark dark:text-white mb-4">
              Add {activeSubTab === "visits" ? "Vet Visit" : activeSubTab.slice(0, -1)}
            </h3>

            <form onSubmit={handleAddSubmit} className="flex flex-col gap-3">
              
              {/* VACCINE FORM FIELDS */}
              {activeSubTab === "vaccines" && (
                <>
                  <div>
                    <label>Vaccine Name *</label>
                    <input
                      type="text"
                      value={vaxName}
                      onChange={(e) => setVaxName(e.target.value)}
                      placeholder="e.g. Rabies, DHPP"
                      className="theme-input text-sm py-2"
                      required
                    />
                  </div>
                  <div>
                    <label>Due Date *</label>
                    <input
                      type="date"
                      value={vaxDueDate}
                      onChange={(e) => setVaxDueDate(e.target.value)}
                      className="theme-input text-sm py-2"
                      required
                    />
                  </div>
                  <div>
                    <label>Administered Date (if already given)</label>
                    <input
                      type="date"
                      value={vaxAdminDate}
                      onChange={(e) => setVaxAdminDate(e.target.value)}
                      className="theme-input text-sm py-2"
                    />
                  </div>
                  <div>
                    <label>Notes</label>
                    <textarea
                      value={vaxNotes}
                      onChange={(e) => setVaxNotes(e.target.value)}
                      placeholder="Lot number, next instructions..."
                      className="theme-input text-sm"
                    />
                  </div>
                </>
              )}

              {/* MEDICATION FORM FIELDS */}
              {activeSubTab === "medications" && (
                <>
                  <div>
                    <label>Medication Name *</label>
                    <input
                      type="text"
                      value={medName}
                      onChange={(e) => setMedName(e.target.value)}
                      placeholder="e.g. Apoquel, Dewormer"
                      className="theme-input text-sm py-2"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label>Dosage *</label>
                      <input
                        type="text"
                        value={medDosage}
                        onChange={(e) => setMedDosage(e.target.value)}
                        placeholder="e.g. 1 pill, 2ml"
                        className="theme-input text-sm py-2"
                        required
                      />
                    </div>
                    <div>
                      <label>Frequency</label>
                      <select
                        value={medFrequency}
                        onChange={(e) => setMedFrequency(e.target.value)}
                        className="theme-input text-sm py-2"
                      >
                        <option value="Daily">Daily</option>
                        <option value="Twice Daily">Twice Daily</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Monthly">Monthly</option>
                        <option value="As Needed">As Needed</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label>Start Date *</label>
                      <input
                        type="date"
                        value={medStartDate}
                        onChange={(e) => setMedStartDate(e.target.value)}
                        className="theme-input text-sm py-2"
                        required
                      />
                    </div>
                    <div>
                      <label>End Date (optional)</label>
                      <input
                        type="date"
                        value={medEndDate}
                        onChange={(e) => setMedEndDate(e.target.value)}
                        className="theme-input text-sm py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label>Administration Instructions</label>
                    <textarea
                      value={medNotes}
                      onChange={(e) => setMedNotes(e.target.value)}
                      placeholder="e.g. Mix with peanut butter, give after meals"
                      className="theme-input text-sm"
                    />
                  </div>
                </>
              )}

              {/* VET VISIT FORM FIELDS */}
              {activeSubTab === "visits" && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label>Clinic Name *</label>
                      <input
                        type="text"
                        value={visitClinic}
                        onChange={(e) => setVisitClinic(e.target.value)}
                        placeholder="VCA Hospital"
                        className="theme-input text-sm py-2"
                        required
                      />
                    </div>
                    <div>
                      <label>Visit Date *</label>
                      <input
                        type="date"
                        value={visitDate}
                        onChange={(e) => setVisitDate(e.target.value)}
                        className="theme-input text-sm py-2"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label>Reason / Purpose *</label>
                      <input
                        type="text"
                        value={visitPurpose}
                        onChange={(e) => setVisitPurpose(e.target.value)}
                        placeholder="e.g. Annual Checkup, Limp"
                        className="theme-input text-sm py-2"
                        required
                      />
                    </div>
                    <div>
                      <label>Vet Name</label>
                      <input
                        type="text"
                        value={visitVetName}
                        onChange={(e) => setVisitVetName(e.target.value)}
                        placeholder="Dr. Smith"
                        className="theme-input text-sm py-2"
                      />
                    </div>
                  </div>
                  <div>
                    <label>Diagnosis Details</label>
                    <input
                      type="text"
                      value={visitDiagnosis}
                      onChange={(e) => setVisitDiagnosis(e.target.value)}
                      placeholder="Ear infection, healthy weight..."
                      className="theme-input text-sm py-2"
                    />
                  </div>
                  <div>
                    <label>Prescriptions Issued</label>
                    <input
                      type="text"
                      value={visitPrescriptions}
                      onChange={(e) => setVisitPrescriptions(e.target.value)}
                      placeholder="Ear drops twice daily for 7 days"
                      className="theme-input text-sm py-2"
                    />
                  </div>
                  <div>
                    <label>Appointment Notes</label>
                    <textarea
                      value={visitNotes}
                      onChange={(e) => setVisitNotes(e.target.value)}
                      placeholder="Weight check looks good. Scheduled next check in 6 months."
                      className="theme-input text-sm"
                    />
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
                  Save Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
