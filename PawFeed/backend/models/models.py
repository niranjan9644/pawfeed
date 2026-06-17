import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Text, JSON
from sqlalchemy.orm import relationship
from backend.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    full_name = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    pets = relationship("Pet", back_populates="owner", cascade="all, delete-orphan")


class Pet(Base):
    __tablename__ = "pets"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    species = Column(String, nullable=False)  # Dog, Cat, Fish, etc.
    breed = Column(String, nullable=True)
    age = Column(Float, nullable=True)
    weight = Column(Float, nullable=True)
    birthday = Column(String, nullable=True)
    allergies = Column(Text, nullable=True)
    medical_conditions = Column(Text, nullable=True)
    activity_level = Column(String, nullable=True)  # Low, Moderate, Active, etc.
    water_goal = Column(Float, default=500.0)  # ml
    food_preference = Column(String, nullable=True)  # Dry, Wet, Homemade, Mixed
    color_theme = Column(String, default="#FFD5A8")
    avatar_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

    owner = relationship("User", back_populates="pets")
    meals = relationship("Meal", back_populates="pet", cascade="all, delete-orphan")
    weight_entries = relationship("WeightEntry", back_populates="pet", cascade="all, delete-orphan")
    vaccines = relationship("Vaccine", back_populates="pet", cascade="all, delete-orphan")
    medications = relationship("Medication", back_populates="pet", cascade="all, delete-orphan")
    vet_visits = relationship("VetVisit", back_populates="pet", cascade="all, delete-orphan")
    stock_items = relationship("StockItem", back_populates="pet", cascade="all, delete-orphan")
    expenses = relationship("Expense", back_populates="pet", cascade="all, delete-orphan")
    journal_entries = relationship("JournalEntry", back_populates="pet", cascade="all, delete-orphan")
    streaks = relationship("Streak", back_populates="pet", uselist=False, cascade="all, delete-orphan")
    checklist_items = relationship("ChecklistItem", back_populates="pet", cascade="all, delete-orphan")


class Meal(Base):
    __tablename__ = "meals"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="CASCADE"), nullable=False)
    food_type = Column(String, nullable=False)  # Morning Kibble, Lunch Meat, etc.
    quantity = Column(Float, nullable=True)  # in grams or units
    portion_size = Column(String, nullable=True)  # e.g., "1/2 cup", "200g"
    time = Column(DateTime, default=datetime.datetime.utcnow)
    status = Column(String, default="fed")  # fed, skipped, missed
    calories = Column(Float, default=0.0)
    protein = Column(Float, default=0.0)
    fat = Column(Float, default=0.0)
    fiber = Column(Float, default=0.0)
    carbs = Column(Float, default=0.0)
    water_amount = Column(Float, default=0.0)  # If logged as water

    pet = relationship("Pet", back_populates="meals")


class WeightEntry(Base):
    __tablename__ = "weight_entries"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="CASCADE"), nullable=False)
    weight = Column(Float, nullable=False)
    date = Column(DateTime, default=datetime.datetime.utcnow)
    note = Column(String, nullable=True)

    pet = relationship("Pet", back_populates="weight_entries")


class Vaccine(Base):
    __tablename__ = "vaccines"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    date_given = Column(String, nullable=True)
    due_date = Column(String, nullable=False)
    administered_by = Column(String, nullable=True)
    status = Column(String, default="Pending")  # Pending, Administered

    pet = relationship("Pet", back_populates="vaccines")


class Medication(Base):
    __tablename__ = "medications"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    dosage = Column(String, nullable=False)
    schedule = Column(String, nullable=True)  # e.g. "Every morning", "Once a day"
    start_date = Column(String, nullable=True)
    end_date = Column(String, nullable=True)
    frequency = Column(String, nullable=True)
    status = Column(String, default="Active")  # Active, Completed, Paused
    last_taken = Column(DateTime, nullable=True)

    pet = relationship("Pet", back_populates="medications")


class VetVisit(Base):
    __tablename__ = "vet_visits"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="CASCADE"), nullable=False)
    date = Column(String, nullable=False)
    doctor = Column(String, nullable=True)
    clinic = Column(String, nullable=True)
    notes = Column(Text, nullable=True)
    prescriptions = Column(Text, nullable=True)

    pet = relationship("Pet", back_populates="vet_visits")


class StockItem(Base):
    __tablename__ = "stock_items"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="CASCADE"), nullable=False)
    name = Column(String, nullable=False)
    type = Column(String, default="Food")  # Food, Medicine, Other
    quantity = Column(Float, default=0.0)
    unit = Column(String, default="g")  # g, kg, pieces, ml, cans
    low_stock_threshold = Column(Float, default=100.0)
    portion_decrement = Column(Float, default=0.0)  # amount to auto-deduct when meal logged

    pet = relationship("Pet", back_populates="stock_items")


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="CASCADE"), nullable=False)
    category = Column(String, nullable=False)  # Food, Vet, Grooming, Toys, Meds, Other
    amount = Column(Float, nullable=False)
    date = Column(String, nullable=False)
    description = Column(String, nullable=True)

    pet = relationship("Pet", back_populates="expenses")


class JournalEntry(Base):
    __tablename__ = "journal_entries"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=True)
    notes = Column(Text, nullable=False)
    mood = Column(String, nullable=True)  # Happy, Tired, Sad, Calm, Grumpy
    date = Column(String, nullable=False)
    photo_url = Column(String, nullable=True)

    pet = relationship("Pet", back_populates="journal_entries")


class Streak(Base):
    __tablename__ = "streaks"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="CASCADE"), unique=True, nullable=False)
    feeding_streak = Column(Integer, default=0)
    hydration_streak = Column(Integer, default=0)
    care_streak = Column(Integer, default=0)
    last_feeding_date = Column(String, nullable=True)
    last_hydration_date = Column(String, nullable=True)
    last_care_date = Column(String, nullable=True)

    pet = relationship("Pet", back_populates="streaks")


class ChecklistItem(Base):
    __tablename__ = "checklist_items"

    id = Column(Integer, primary_key=True, index=True)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="CASCADE"), nullable=False)
    title = Column(String, nullable=False)
    completed = Column(Boolean, default=False)
    date = Column(String, nullable=False)  # YYYY-MM-DD

    pet = relationship("Pet", back_populates="checklist_items")


class Recipe(Base):
    __tablename__ = "recipes"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    animal = Column(String, nullable=False)  # Dog, Cat, Fish, Rabbit, Bird
    age_group = Column(String, default="Adult")  # Puppy/Kitten, Adult, Senior
    meal_type = Column(String, default="Dinner")  # Breakfast, Lunch, Dinner, Snack
    cook_time = Column(String, default="10 mins")
    difficulty = Column(String, default="Easy")  # Easy, Medium, Hard
    ingredients = Column(JSON, nullable=False)  # List of ingredients
    steps = Column(JSON, nullable=False)  # List of prep steps
    protein = Column(String, nullable=True)
    fiber = Column(String, nullable=True)
    fat = Column(String, nullable=True)
    calories = Column(String, nullable=True)
    benefits = Column(JSON, nullable=True)  # List of benefit tags
    frequency = Column(String, nullable=True)
    vet_tip = Column(Text, nullable=True)
    vet_approved = Column(Boolean, default=False)
    is_custom = Column(Boolean, default=False)
    pet_id = Column(Integer, ForeignKey("pets.id", ondelete="SET NULL"), nullable=True)  # if custom for a pet
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
