import os
import json
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session

from backend.config import settings
from backend.database import engine, Base, SessionLocal
from backend.routes import (
    auth_router, pets_router, meals_router, nutrition_router,
    weight_router, health_router, recipes_router, stock_router,
    expenses_router, journal_router, streaks_router, ai_router
)
from backend.models import Recipe, User, Pet, Streak, Meal, StockItem, WeightEntry
from backend.auth_utils import get_password_hash
import datetime

app = FastAPI(title=settings.PROJECT_NAME)

# CORS configuration
# Allow credentials (cookies) to be sent from the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create upload directory if it doesn't exist
UPLOAD_DIR = "uploads"
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

# Mount uploads folder statically
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

# Include Routers
app.include_router(auth_router)
app.include_router(pets_router)
app.include_router(meals_router)
app.include_router(nutrition_router)
app.include_router(weight_router)
app.include_router(health_router)
app.include_router(recipes_router)
app.include_router(stock_router)
app.include_router(expenses_router)
app.include_router(journal_router)
app.include_router(streaks_router)
app.include_router(ai_router)


# Seeding and Startup event
@app.on_event("startup")
def startup_populate_db():
    # Create tables
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # 1. Seed default user if not exists
        admin = db.query(User).filter(User.email == "admin@pawfeed.com").first()
        if not admin:
            admin = User(
                email="admin@pawfeed.com",
                hashed_password=get_password_hash("admin123"),
                full_name="Alex & Pets"
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)
            print("Seeded default user: admin@pawfeed.com / admin123")
            
            # 2. Seed default pets for admin
            # Bruno the Dog
            bruno = Pet(
                user_id=admin.id,
                name="Bruno",
                species="Dog",
                breed="Golden Retriever",
                age=3.0,
                weight=28.5,
                birthday="2023-03-15",
                allergies="Corn, Wheat",
                medical_conditions="Sensitive Stomach",
                activity_level="Active",
                water_goal=1600.0,
                food_preference="Wet Food",
                color_theme="#FFD5A8",
                avatar_url=None
            )
            
            # Luna the Cat
            luna = Pet(
                user_id=admin.id,
                name="Luna",
                species="Cat",
                breed="Siamese",
                age=2.0,
                weight=4.2,
                birthday="2024-05-10",
                allergies="None",
                medical_conditions="None",
                activity_level="Moderate",
                water_goal=250.0,
                food_preference="Mixed Food",
                color_theme="#FFCCE0",
                avatar_url=None
            )
            
            # Mochi the Rabbit
            mochi = Pet(
                user_id=admin.id,
                name="Mochi",
                species="Rabbit",
                breed="Angora",
                age=1.5,
                weight=2.1,
                birthday="2024-11-01",
                allergies="Alfalfa (Adult)",
                medical_conditions="None",
                activity_level="Moderate",
                water_goal=200.0,
                food_preference="Dry Food",
                color_theme="#FFF5B7",
                avatar_url=None
            )
            
            db.add_all([bruno, luna, mochi])
            db.commit()
            db.refresh(bruno)
            db.refresh(luna)
            db.refresh(mochi)
            
            # Seed Streaks
            db.add_all([
                Streak(pet_id=bruno.id, feeding_streak=5, hydration_streak=4, care_streak=5, 
                       last_feeding_date=datetime.date.today().strftime("%Y-%m-%d")),
                Streak(pet_id=luna.id, feeding_streak=12, hydration_streak=10, care_streak=12, 
                       last_feeding_date=datetime.date.today().strftime("%Y-%m-%d")),
                Streak(pet_id=mochi.id, feeding_streak=3, hydration_streak=3, care_streak=4, 
                       last_feeding_date=datetime.date.today().strftime("%Y-%m-%d"))
            ])
            
            # Seed starting weight entries
            db.add_all([
                WeightEntry(pet_id=bruno.id, weight=28.0, date=datetime.datetime.utcnow() - datetime.timedelta(days=30), note="Monthly check"),
                WeightEntry(pet_id=bruno.id, weight=28.5, date=datetime.datetime.utcnow(), note="Profile Sync"),
                WeightEntry(pet_id=luna.id, weight=4.0, date=datetime.datetime.utcnow() - datetime.timedelta(days=30)),
                WeightEntry(pet_id=luna.id, weight=4.2, date=datetime.datetime.utcnow()),
                WeightEntry(pet_id=mochi.id, weight=2.1, date=datetime.datetime.utcnow())
            ])
            
            # Seed starting stock items
            db.add_all([
                StockItem(pet_id=bruno.id, name="Royal Canin Golden Wet", type="Food", quantity=1200.0, unit="g", low_stock_threshold=500.0, portion_decrement=200.0),
                StockItem(pet_id=bruno.id, name="Heartworm Pills", type="Medicine", quantity=6.0, unit="pieces", low_stock_threshold=2.0, portion_decrement=1.0),
                StockItem(pet_id=luna.id, name="Siamese Dry Salmon Kibble", type="Food", quantity=2500.0, unit="g", low_stock_threshold=800.0, portion_decrement=60.0),
                StockItem(pet_id=mochi.id, name="Timothy Hay Pellets", type="Food", quantity=150.0, unit="g", low_stock_threshold=200.0, portion_decrement=30.0)  # Trigger low stock!
            ])
            
            # Seed some logged meals for today so dashboard is not empty
            today_start = datetime.datetime.combine(datetime.date.today(), datetime.time.min)
            db.add_all([
                # Bruno meals
                Meal(pet_id=bruno.id, food_type="Morning Royal Canin", quantity=200.0, portion_size="200g", time=today_start + datetime.timedelta(hours=8), status="fed", calories=320.0, protein=24.0, fat=12.0, fiber=2.0, carbs=15.0),
                Meal(pet_id=bruno.id, food_type="Hydration refill", quantity=0.0, portion_size="400ml", time=today_start + datetime.timedelta(hours=9), status="fed", water_amount=400.0),
                Meal(pet_id=bruno.id, food_type="Hydration refill 2", quantity=0.0, portion_size="600ml", time=today_start + datetime.timedelta(hours=14), status="fed", water_amount=600.0),
                
                # Luna meals
                Meal(pet_id=luna.id, food_type="Morning Salmon Kibble", quantity=60.0, portion_size="60g", time=today_start + datetime.timedelta(hours=7), status="fed", calories=180.0, protein=15.0, fat=8.0, fiber=1.0, carbs=10.0),
                Meal(pet_id=luna.id, food_type="Wet Treat", quantity=40.0, portion_size="1 can", time=today_start + datetime.timedelta(hours=13), status="fed", calories=80.0, protein=8.0, fat=2.0, fiber=0.2, carbs=1.5),
                Meal(pet_id=luna.id, food_type="Water refill", quantity=0.0, portion_size="200ml", time=today_start + datetime.timedelta(hours=8), status="fed", water_amount=200.0)
            ])
            
            db.commit()
            print("Seeded starting pets, streaks, stocks, and daily meals.")

        # 3. Seed Preset Recipes from recipeDB.json
        recipe_count = db.query(Recipe).filter(Recipe.is_custom == False).count()
        if recipe_count == 0:
            # Look for recipeDB.json in scratch directory
            json_path = "../recipeDB.json"
            if not os.path.exists(json_path):
                # check alternate paths
                json_path = "recipeDB.json"
                if not os.path.exists(json_path):
                    json_path = "C:\\Users\\vanga\\.gemini\\antigravity\\scratch\\recipeDB.json"
                    
            if os.path.exists(json_path):
                with open(json_path, "r", encoding="utf-8") as f:
                    r_db = json.load(f)
                    
                added_recipes = 0
                for animal, r_list in r_db.items():
                    for r in r_list:
                        nut = r.get("nutrition", {})
                        recipe = Recipe(
                            name=r.get("name"),
                            animal=animal,
                            age_group=r.get("ageGroup", "Adult"),
                            meal_type=r.get("mealType", "Dinner"),
                            cook_time=r.get("cookTime", "10 mins"),
                            difficulty=r.get("difficulty", "Easy"),
                            ingredients=r.get("ingredients", []),
                            steps=r.get("steps", []),
                            protein=nut.get("protein"),
                            fiber=nut.get("fiber"),
                            fat=nut.get("fat"),
                            calories=nut.get("calories"),
                            benefits=r.get("benefits", []),
                            frequency=r.get("frequency"),
                            vet_tip=r.get("vetTip"),
                            vet_approved=True,
                            is_custom=False
                        )
                        db.add(recipe)
                        added_recipes += 1
                db.commit()
                print(f"Seeded {added_recipes} preset recipes from recipeDB.json.")
            else:
                print("recipeDB.json not found, skipping recipe seeding.")
                
    except Exception as e:
        print("Error during database seeding:", e)
        db.rollback()
    finally:
        db.close()

@app.get("/")
def read_root():
    return {"message": "Welcome to PawFeed AI Pet Care API. Visit /docs for documentation."}
