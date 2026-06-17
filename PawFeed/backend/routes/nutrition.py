import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.models import Pet, Meal
from backend.schemas import DailyNutrition, WeeklyNutritionPoint
from backend.auth_utils import get_current_user
from backend.models import User
from backend.ai import analyze_nutrition

router = APIRouter(prefix="/nutrition", tags=["nutrition"])

@router.get("/daily", response_model=DailyNutrition)
async def get_daily_nutrition(
    pet_id: int, 
    date: Optional[str] = None, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    # Set date
    if date:
        try:
            target_date = datetime.datetime.strptime(date, "%Y-%m-%d").date()
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")
    else:
        target_date = datetime.date.today()
        
    # Query meals
    meals = db.query(Meal).filter(
        Meal.pet_id == pet_id,
        Meal.time >= datetime.datetime.combine(target_date, datetime.time.min),
        Meal.time <= datetime.datetime.combine(target_date, datetime.time.max)
    ).all()
    
    # Aggregates
    calories = sum(m.calories for m in meals if m.calories)
    protein = sum(m.protein for m in meals if m.protein)
    fat = sum(m.fat for m in meals if m.fat)
    fiber = sum(m.fiber for m in meals if m.fiber)
    carbs = sum(m.carbs for m in meals if m.carbs)
    # Both logged as water type OR meal log with water amount
    water = sum(m.water_amount for m in meals if m.water_amount)
    
    # Get AI Insights
    pet_profile = {
        "name": pet.name,
        "species": pet.species,
        "breed": pet.breed,
        "age": pet.age,
        "weight": pet.weight,
        "allergies": pet.allergies,
        "medical_conditions": pet.medical_conditions,
        "water_goal": pet.water_goal
    }
    
    meals_dict_list = []
    for m in meals:
        meals_dict_list.append({
            "food_type": m.food_type,
            "quantity": m.quantity,
            "portion_size": m.portion_size,
            "calories": m.calories,
            "water_amount": m.water_amount
        })
        
    ai_res = await analyze_nutrition(meals_dict_list, pet_profile)
    
    return DailyNutrition(
        calories=calories,
        protein=protein,
        fat=fat,
        fiber=fiber,
        carbs=carbs,
        water=water,
        water_goal=pet.water_goal or 500.0,
        nutrition_score=ai_res.get("nutrition_score", 100),
        insight=ai_res.get("insight", "No insight generated.")
    )

@router.get("/weekly", response_model=List[WeeklyNutritionPoint])
def get_weekly_nutrition(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    # Get last 7 days including today
    today = datetime.date.today()
    days_list = [today - datetime.timedelta(days=i) for i in range(6, -1, -1)]
    
    weekly_points = []
    for day in days_list:
        meals = db.query(Meal).filter(
            Meal.pet_id == pet_id,
            Meal.time >= datetime.datetime.combine(day, datetime.time.min),
            Meal.time <= datetime.datetime.combine(day, datetime.time.max)
        ).all()
        
        calories = sum(m.calories for m in meals if m.calories)
        water = sum(m.water_amount for m in meals if m.water_amount)
        protein = sum(m.protein for m in meals if m.protein)
        carbs = sum(m.carbs for m in meals if m.carbs)
        fat = sum(m.fat for m in meals if m.fat)
        
        # Day of week abbreviation (e.g., 'Mon', 'Tue')
        day_name = day.strftime("%a")
        
        weekly_points.append(WeeklyNutritionPoint(
            day=day_name,
            calories=calories,
            water=water,
            protein=protein,
            carbs=carbs,
            fat=fat
        ))
        
    return weekly_points
