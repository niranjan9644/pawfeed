import { create } from "zustand";
import api from "@/lib/api";

export interface PetProfile {
  id: number;
  user_id: number;
  name: string;
  species: string;
  breed: string | null;
  age: number | null;
  weight: number | null;
  birthday: string | null;
  allergies: string | null;
  medical_conditions: string | null;
  activity_level: string | null;
  water_goal: number;
  food_preference: string | null;
  color_theme: string;
  avatar_url: string | null;
  created_at: string;
}

export interface StreakInfo {
  feeding_streak: number;
  hydration_streak: number;
  care_streak: number;
  last_feeding_date: string | null;
  last_hydration_date: string | null;
  last_care_date: string | null;
}

interface PetState {
  pets: PetProfile[];
  activePet: PetProfile | null;
  streaks: StreakInfo | null;
  loading: boolean;
  error: string | null;
  fetchPets: () => Promise<void>;
  setActivePet: (pet: PetProfile) => void;
  fetchActivePetStreaks: () => Promise<void>;
  addPet: (petData: any) => Promise<boolean>;
  updatePet: (id: number, petData: any) => Promise<boolean>;
  deletePet: (id: number) => Promise<boolean>;
  updateAvatar: (id: number, file: File) => Promise<string | null>;
}

export const usePetStore = create<PetState>((set, get) => ({
  pets: [],
  activePet: null,
  streaks: null,
  loading: false,
  error: null,

  fetchPets: async () => {
    set({ loading: true, error: null });
    try {
      const response = await api.get("/pets");
      const pets = response.data;
      set({ pets, loading: false });

      // Automatically select active pet
      if (pets.length > 0) {
        const storedPetId = localStorage.getItem("activePetId");
        const match = pets.find((p: any) => p.id.toString() === storedPetId);
        const selected = match || pets[0];
        set({ activePet: selected });
        localStorage.setItem("activePetId", selected.id.toString());
        // Load streaks for the active pet
        await get().fetchActivePetStreaks();
      } else {
        set({ activePet: null, streaks: null });
      }
    } catch (err: any) {
      set({ error: "Failed to load pet profiles.", loading: false });
    }
  },

  setActivePet: (pet) => {
    set({ activePet: pet, streaks: null });
    localStorage.setItem("activePetId", pet.id.toString());
    get().fetchActivePetStreaks();
  },

  fetchActivePetStreaks: async () => {
    const { activePet } = get();
    if (!activePet) return;
    try {
      // First decay/check streaks
      await api.post(`/streaks/check?pet_id=${activePet.id}`);
      // Get updated streaks
      const response = await api.get(`/streaks?pet_id=${activePet.id}`);
      set({ streaks: response.data });
    } catch (err) {
      console.error("Failed to load streaks.", err);
    }
  },

  addPet: async (petData) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post("/pets", petData);
      const newPet = response.data;
      set((state) => {
        const updatedPets = [...state.pets, newPet];
        return {
          pets: updatedPets,
          activePet: newPet,
          loading: false
        };
      });
      localStorage.setItem("activePetId", newPet.id.toString());
      await get().fetchActivePetStreaks();
      return true;
    } catch (err: any) {
      set({ error: "Failed to add pet.", loading: false });
      return false;
    }
  },

  updatePet: async (id, petData) => {
    set({ loading: true, error: null });
    try {
      const response = await api.put(`/pets/${id}`, petData);
      const updatedPet = response.data;
      set((state) => {
        const updatedPets = state.pets.map((p) => (p.id === id ? updatedPet : p));
        const active = state.activePet?.id === id ? updatedPet : state.activePet;
        return {
          pets: updatedPets,
          activePet: active,
          loading: false
        };
      });
      return true;
    } catch (err: any) {
      set({ error: "Failed to update pet details.", loading: false });
      return false;
    }
  },

  deletePet: async (id) => {
    set({ loading: true, error: null });
    try {
      await api.delete(`/pets/${id}`);
      set((state) => {
        const updatedPets = state.pets.filter((p) => p.id !== id);
        const nextActive = updatedPets.length > 0 ? updatedPets[0] : null;
        if (nextActive) {
          localStorage.setItem("activePetId", nextActive.id.toString());
        } else {
          localStorage.removeItem("activePetId");
        }
        return {
          pets: updatedPets,
          activePet: nextActive,
          loading: false
        };
      });
      if (get().activePet) {
        await get().fetchActivePetStreaks();
      } else {
        set({ streaks: null });
      }
      return true;
    } catch (err: any) {
      set({ error: "Failed to delete pet profile.", loading: false });
      return false;
    }
  },

  updateAvatar: async (id, file) => {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await api.post(`/pets/${id}/avatar`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      const avatarUrl = response.data.avatar_url;
      
      // Update in local state
      set((state) => {
        const updatedPets = state.pets.map((p) => 
          p.id === id ? { ...p, avatar_url: avatarUrl } : p
        );
        const active = state.activePet?.id === id 
          ? { ...state.activePet, avatar_url: avatarUrl } 
          : state.activePet;
        return {
          pets: updatedPets,
          activePet: active
        };
      });
      return avatarUrl;
    } catch (err) {
      console.error("Failed to upload avatar.", err);
      return null;
    }
  }
}));
