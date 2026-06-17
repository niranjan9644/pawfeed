import os
import json
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any
from backend.database import get_db
from backend.models import Pet, Meal
from backend.schemas import (
    AIChatRequest, AIChatResponse,
    AISymptomRequest, AISymptomResponse,
    AIMealPlanRequest, AIMealPlanResponse
)
from backend.auth_utils import get_current_user
from backend.models import User
import backend.ai as ai_module
import datetime

router = APIRouter(prefix="/ai", tags=["ai"])

CHAT_HISTORY_DIR = "chat_history"
if not os.path.exists(CHAT_HISTORY_DIR):
    os.makedirs(CHAT_HISTORY_DIR)

def get_chat_history_file(pet_id: int) -> str:
    return os.path.join(CHAT_HISTORY_DIR, f"pet_{pet_id}.json")

def load_chat_history(pet_id: int) -> List[Dict[str, str]]:
    filepath = get_chat_history_file(pet_id)
    if os.path.exists(filepath):
        try:
            with open(filepath, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception:
            return []
    return []

def save_chat_history(pet_id: int, history: List[Dict[str, str]]):
    filepath = get_chat_history_file(pet_id)
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(history, f, indent=2, ensure_ascii=False)


@router.post("/chat", response_model=AIChatResponse)
async def chat_with_vet(
    chat_req: AIChatRequest, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == chat_req.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    pet_context = {
        "name": pet.name,
        "species": pet.species,
        "breed": pet.breed,
        "age": pet.age,
        "weight": pet.weight,
        "allergies": pet.allergies,
        "medical_conditions": pet.medical_conditions
    }
    
    # Load stored history
    history = load_chat_history(pet.id)
    
    # Call Claude AI Vet
    response_text = await ai_module.chat_response(chat_req.message, pet_context, history)
    
    # Append message and response to history
    history.append({"role": "user", "content": chat_req.message})
    history.append({"role": "assistant", "content": response_text})
    
    # Keep history within reasonable bounds (last 20 messages)
    if len(history) > 30:
        history = history[-30:]
        
    save_chat_history(pet.id, history)
    
    return AIChatResponse(response=response_text)

@router.get("/chat/history/{pet_id}")
def get_chat_history(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    return load_chat_history(pet_id)

@router.post("/meal-plan", response_model=AIMealPlanResponse)
async def get_ai_meal_plan(
    plan_req: AIMealPlanRequest, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == plan_req.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    pet_profile = {
        "name": pet.name,
        "species": pet.species,
        "breed": pet.breed,
        "age": pet.age,
        "weight": pet.weight,
        "allergies": pet.allergies,
        "medical_conditions": pet.medical_conditions,
        "food_preference": pet.food_preference,
        "activity_level": pet.activity_level
    }
    
    plan = await ai_module.generate_meal_plan(pet_profile)
    return plan

@router.get("/weekly-report/{pet_id}")
async def get_weekly_ai_report(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    # Gather weekly aggregates
    today = datetime.date.today()
    one_week_ago = today - datetime.timedelta(days=7)
    
    meals = db.query(Meal).filter(
        Meal.pet_id == pet_id,
        Meal.time >= datetime.datetime.combine(one_week_ago, datetime.time.min)
    ).all()
    
    water_logged = sum(m.water_amount for m in meals if m.water_amount)
    meals_count = len([m for m in meals if m.status == "fed" and not m.water_amount])
    
    week_data = {
        "meals_count": meals_count,
        "water_logged": water_logged,
        "calories_total": sum(m.calories for m in meals if m.calories),
        "days_logged": len(set(m.time.date() for m in meals))
    }
    
    pet_profile = {
        "name": pet.name,
        "species": pet.species,
        "breed": pet.breed,
        "age": pet.age,
        "weight": pet.weight,
        "allergies": pet.allergies,
        "medical_conditions": pet.medical_conditions
    }
    
    report = await ai_module.generate_weekly_report(pet_profile, week_data)
    return report

@router.post("/symptom-check", response_model=AISymptomResponse)
async def check_pet_symptoms(
    req: AISymptomRequest, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == req.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    pet_profile = {
        "name": pet.name,
        "species": pet.species,
        "breed": pet.breed,
        "age": pet.age,
        "weight": pet.weight,
        "allergies": pet.allergies,
        "medical_conditions": pet.medical_conditions
    }
    
    report = await ai_module.check_symptoms(req.symptoms, pet_profile, req.description or "")
    return report

@router.get("/daily-tip/{pet_id}")
async def get_daily_pet_tip(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        # Default tip if pet not found
        return {"tip": "Ensure your pets have fresh water daily to support digestion and kidney function."}
        
    pet_profile = {
        "name": pet.name,
        "species": pet.species,
        "age": pet.age,
        "breed": pet.breed
    }
    tip = await ai_module.generate_daily_tip(pet_profile)
    return {"tip": tip}
