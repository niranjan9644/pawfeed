from pydantic import BaseModel, EmailStr, Field
from typing import List, Optional, Any
from datetime import datetime

# Common config for ORM mapping
class ORMBase(BaseModel):
    class Config:
        from_attributes = True
        orm_mode = True

# --- AUTH SCHEMAS ---
class UserBase(ORMBase):
    email: EmailStr
    full_name: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    created_at: datetime

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None

class LoginRequest(BaseModel):
    email: str
    password: str

class ForgotRequest(BaseModel):
    email: str


# --- PET SCHEMAS ---
class PetBase(ORMBase):
    name: str
    species: str
    breed: Optional[str] = None
    age: Optional[float] = None
    weight: Optional[float] = None
    birthday: Optional[str] = None
    allergies: Optional[str] = None
    medical_conditions: Optional[str] = None
    activity_level: Optional[str] = None
    water_goal: Optional[float] = 500.0
    food_preference: Optional[str] = None
    color_theme: Optional[str] = "#FFD5A8"
    avatar_url: Optional[str] = None

class PetCreate(PetBase):
    pass

class PetUpdate(BaseModel):
    name: Optional[str] = None
    species: Optional[str] = None
    breed: Optional[str] = None
    age: Optional[float] = None
    weight: Optional[float] = None
    birthday: Optional[str] = None
    allergies: Optional[str] = None
    medical_conditions: Optional[str] = None
    activity_level: Optional[str] = None
    water_goal: Optional[float] = None
    food_preference: Optional[str] = None
    color_theme: Optional[str] = None
    avatar_url: Optional[str] = None

    class Config:
        from_attributes = True

class PetResponse(PetBase):
    id: int
    user_id: int
    created_at: datetime


# --- MEAL SCHEMAS ---
class MealBase(ORMBase):
    food_type: str
    quantity: Optional[float] = None
    portion_size: Optional[str] = None
    time: Optional[datetime] = None
    status: Optional[str] = "fed"  # fed, skipped, missed
    calories: Optional[float] = 0.0
    protein: Optional[float] = 0.0
    fat: Optional[float] = 0.0
    fiber: Optional[float] = 0.0
    carbs: Optional[float] = 0.0
    water_amount: Optional[float] = 0.0

class MealCreate(MealBase):
    pet_id: int

class MealResponse(MealBase):
    id: int
    pet_id: int


# --- NUTRITION SCHEMAS ---
class DailyNutrition(BaseModel):
    calories: float = 0.0
    protein: float = 0.0
    fat: float = 0.0
    fiber: float = 0.0
    carbs: float = 0.0
    water: float = 0.0
    water_goal: float = 500.0
    nutrition_score: int = 100
    insight: Optional[str] = None

class WeeklyNutritionPoint(BaseModel):
    day: str  # Mon, Tue, etc.
    calories: float
    water: float
    protein: float
    carbs: float
    fat: float


# --- WEIGHT SCHEMAS ---
class WeightBase(ORMBase):
    weight: float
    date: Optional[datetime] = None
    note: Optional[str] = None

class WeightCreate(WeightBase):
    pet_id: int

class WeightResponse(WeightBase):
    id: int
    pet_id: int


# --- VACCINE SCHEMAS ---
class VaccineBase(ORMBase):
    name: str
    date_given: Optional[str] = None
    due_date: str
    administered_by: Optional[str] = None
    status: Optional[str] = "Pending"  # Pending, Administered

class VaccineCreate(VaccineBase):
    pet_id: int

class VaccineResponse(VaccineBase):
    id: int
    pet_id: int


# --- MEDICATION SCHEMAS ---
class MedicationBase(ORMBase):
    name: str
    dosage: str
    schedule: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    frequency: Optional[str] = None
    status: Optional[str] = "Active"
    last_taken: Optional[datetime] = None

class MedicationCreate(MedicationBase):
    pet_id: int

class MedicationResponse(MedicationBase):
    id: int
    pet_id: int


# --- VET VISIT SCHEMAS ---
class VetVisitBase(ORMBase):
    date: str
    doctor: Optional[str] = None
    clinic: Optional[str] = None
    notes: Optional[str] = None
    prescriptions: Optional[str] = None

class VetVisitCreate(VetVisitBase):
    pet_id: int

class VetVisitResponse(VetVisitBase):
    id: int
    pet_id: int


# --- STOCK SCHEMAS ---
class StockBase(ORMBase):
    name: str
    type: Optional[str] = "Food"
    quantity: float
    unit: Optional[str] = "g"
    low_stock_threshold: Optional[float] = 100.0
    portion_decrement: Optional[float] = 0.0

class StockCreate(StockBase):
    pet_id: int

class StockResponse(StockBase):
    id: int
    pet_id: int


# --- EXPENSE SCHEMAS ---
class ExpenseBase(ORMBase):
    category: str
    amount: float
    date: str
    description: Optional[str] = None

class ExpenseCreate(ExpenseBase):
    pet_id: int

class ExpenseResponse(ExpenseBase):
    id: int
    pet_id: int


# --- JOURNAL SCHEMAS ---
class JournalBase(ORMBase):
    title: Optional[str] = None
    notes: str
    mood: Optional[str] = None
    date: str
    photo_url: Optional[str] = None

class JournalCreate(JournalBase):
    pet_id: int

class JournalResponse(JournalBase):
    id: int
    pet_id: int


# --- STREAK SCHEMAS ---
class StreakResponse(ORMBase):
    id: int
    pet_id: int
    feeding_streak: int
    hydration_streak: int
    care_streak: int
    last_feeding_date: Optional[str] = None
    last_hydration_date: Optional[str] = None
    last_care_date: Optional[str] = None


# --- CHECKLIST SCHEMAS ---
class ChecklistItemBase(ORMBase):
    title: str
    completed: Optional[bool] = False
    date: str

class ChecklistItemCreate(ChecklistItemBase):
    pet_id: int

class ChecklistItemResponse(ChecklistItemBase):
    id: int
    pet_id: int


# --- RECIPE SCHEMAS ---
class RecipeBase(ORMBase):
    name: str
    animal: str
    age_group: Optional[str] = "Adult"
    meal_type: Optional[str] = "Dinner"
    cook_time: Optional[str] = "10 mins"
    difficulty: Optional[str] = "Easy"
    ingredients: List[str]
    steps: List[str]
    protein: Optional[str] = None
    fiber: Optional[str] = None
    fat: Optional[str] = None
    calories: Optional[str] = None
    benefits: Optional[List[str]] = None
    frequency: Optional[str] = None
    vet_tip: Optional[str] = None
    vet_approved: Optional[bool] = False
    is_custom: Optional[bool] = False
    pet_id: Optional[int] = None

class RecipeCreate(RecipeBase):
    pass

class RecipeResponse(RecipeBase):
    id: int
    created_at: datetime


# --- AI SCHEMAS ---
class AIChatRequest(BaseModel):
    pet_id: int
    message: str
    history: Optional[List[dict]] = None

class AIChatResponse(BaseModel):
    response: str

class AISymptomRequest(BaseModel):
    pet_id: int
    symptoms: List[str]
    description: Optional[str] = None

class AISymptomResponse(BaseModel):
    possible_issue: str
    severity: str  # Safe, Warning, Emergency
    care_advice: str
    emergency_level: str  # Low, Medium, High, Immediate Vet

class AIMealPlanRequest(BaseModel):
    pet_id: int

class MealPlanInfo(BaseModel):
    name: str
    ingredients: List[str]
    nutrition: dict  # protein, carbs, fat, calories
    time: str  # breakfast, lunch, dinner, snack

class AIMealPlanResponse(BaseModel):
    breakfast: MealPlanInfo
    lunch: MealPlanInfo
    dinner: MealPlanInfo
    snacks: Optional[MealPlanInfo] = None
    water_recommendation: float  # ml
    calories_total: float
