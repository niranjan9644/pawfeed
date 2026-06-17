from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import datetime
from backend.database import get_db
from backend.models import Pet, Streak
from backend.schemas import StreakResponse
from backend.auth_utils import get_current_user
from backend.models import User
from backend.services.streak_service import get_or_create_streak, check_and_decay_streaks

router = APIRouter(prefix="/streaks", tags=["streaks"])

@router.get("", response_model=StreakResponse)
def get_pet_streaks(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    return get_or_create_streak(db, pet_id)

@router.post("/check", response_model=StreakResponse)
def check_streaks(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    today_str = datetime.date.today().strftime("%Y-%m-%d")
    return check_and_decay_streaks(db, pet_id, today_str)
