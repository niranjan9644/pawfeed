import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.models import Meal, Pet, StockItem, Streak
from backend.schemas import MealCreate, MealResponse
from backend.auth_utils import get_current_user
from backend.models import User
from backend.services.streak_service import update_feeding_streak, update_care_streak

router = APIRouter(prefix="/meals", tags=["meals"])

@router.get("", response_model=List[MealResponse])
def get_meals(
    pet_id: int, 
    date: Optional[str] = None, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet ownership
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    query = db.query(Meal).filter(Meal.pet_id == pet_id)
    
    if date:
        try:
            target_date = datetime.datetime.strptime(date, "%Y-%m-%d").date()
            # Filter meals on that day
            query = query.filter(
                Meal.time >= datetime.datetime.combine(target_date, datetime.time.min),
                Meal.time <= datetime.datetime.combine(target_date, datetime.time.max)
            )
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")
            
    return query.order_by(Meal.time.desc()).all()

@router.post("", response_model=MealResponse)
def create_meal(meal_in: MealCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Verify pet ownership
    pet = db.query(Pet).filter(Pet.id == meal_in.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    # Check if time is provided, else default to utcnow
    meal_time = meal_in.time or datetime.datetime.utcnow()
    
    # Create the meal log
    meal = Meal(
        pet_id=meal_in.pet_id,
        food_type=meal_in.food_type,
        quantity=meal_in.quantity,
        portion_size=meal_in.portion_size,
        time=meal_time,
        status=meal_in.status or "fed",
        calories=meal_in.calories or 0.0,
        protein=meal_in.protein or 0.0,
        fat=meal_in.fat or 0.0,
        fiber=meal_in.fiber or 0.0,
        carbs=meal_in.carbs or 0.0,
        water_amount=meal_in.water_amount or 0.0
    )
    
    db.add(meal)
    
    # Auto-deduct from stock if applicable
    low_stock_warning = False
    warning_message = ""
    
    if meal.status == "fed" and meal.quantity:
        # Search stock items for a matching food name
        stock_items = db.query(StockItem).filter(StockItem.pet_id == meal.pet_id).all()
        for item in stock_items:
            # simple substring match (case insensitive)
            if item.name.lower() in meal.food_type.lower() or meal.food_type.lower() in item.name.lower():
                deduction = meal.quantity
                # Deduct from stock
                item.quantity = max(0.0, item.quantity - deduction)
                if item.quantity <= item.low_stock_threshold:
                    low_stock_warning = True
                    warning_message = f"Warning: Stock of '{item.name}' is low ({item.quantity}{item.unit} remaining)."
                break
                
    db.commit()
    db.refresh(meal)
    
    # Update Streaks
    date_str = meal_time.strftime("%Y-%m-%d")
    if meal.status == "fed":
        update_feeding_streak(db, meal.pet_id, date_str)
    update_care_streak(db, meal.pet_id, date_str)
    
    # Return meal with custom headers or fields if needed, but since we use response_model
    # we can append headers or just rely on response data. To be safe, we can add a warning key
    # if we return a custom dict, but since response_model=MealResponse, we can add warning as an HTTP Header!
    # Let's write the response with custom headers.
    from fastapi.responses import JSONResponse
    import json
    
    meal_data = {
        "id": meal.id,
        "pet_id": meal.pet_id,
        "food_type": meal.food_type,
        "quantity": meal.quantity,
        "portion_size": meal.portion_size,
        "time": meal.time.isoformat() if meal.time else None,
        "status": meal.status,
        "calories": meal.calories,
        "protein": meal.protein,
        "fat": meal.fat,
        "fiber": meal.fiber,
        "carbs": meal.carbs,
        "water_amount": meal.water_amount
    }
    
    headers = {}
    if low_stock_warning:
        headers["X-Low-Stock-Warning"] = warning_message
        meal_data["low_stock_warning"] = True
        meal_data["warning_message"] = warning_message
        
    return JSONResponse(content=meal_data, headers=headers)

@router.put("/{id}", response_model=MealResponse)
def update_meal(id: int, meal_in: MealCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    meal = db.query(Meal).filter(Meal.id == id).first()
    if not meal:
        raise HTTPException(status_code=404, detail="Meal log not found.")
        
    # Verify pet ownership
    pet = db.query(Pet).filter(Pet.id == meal.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized to edit this pet's logs.")
        
    meal.food_type = meal_in.food_type
    meal.quantity = meal_in.quantity
    meal.portion_size = meal_in.portion_size
    if meal_in.time:
        meal.time = meal_in.time
    meal.status = meal_in.status or meal.status
    meal.calories = meal_in.calories or 0.0
    meal.protein = meal_in.protein or 0.0
    meal.fat = meal_in.fat or 0.0
    meal.fiber = meal_in.fiber or 0.0
    meal.carbs = meal_in.carbs or 0.0
    meal.water_amount = meal_in.water_amount or 0.0
    
    db.commit()
    db.refresh(meal)
    return meal

@router.delete("/{id}")
def delete_meal(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    meal = db.query(Meal).filter(Meal.id == id).first()
    if not meal:
        raise HTTPException(status_code=404, detail="Meal log not found.")
        
    # Verify pet ownership
    pet = db.query(Pet).filter(Pet.id == meal.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized to edit this pet's logs.")
        
    db.delete(meal)
    db.commit()
    return {"message": "Meal log deleted successfully."}
