import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session
from typing import List
from backend.database import get_db
from backend.models import Pet, Streak, ChecklistItem
from backend.schemas import PetCreate, PetResponse, PetUpdate
from backend.auth_utils import get_current_user
from backend.models import User
from backend.services.streak_service import get_or_create_streak

router = APIRouter(prefix="/pets", tags=["pets"])

UPLOAD_DIR = "uploads"
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

@router.get("", response_model=List[PetResponse])
def get_pets(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.query(Pet).filter(Pet.user_id == current_user.id).all()

@router.post("", response_model=PetResponse)
def create_pet(pet_in: PetCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = Pet(
        user_id=current_user.id,
        name=pet_in.name,
        species=pet_in.species,
        breed=pet_in.breed,
        age=pet_in.age,
        weight=pet_in.weight,
        birthday=pet_in.birthday,
        allergies=pet_in.allergies,
        medical_conditions=pet_in.medical_conditions,
        activity_level=pet_in.activity_level,
        water_goal=pet_in.water_goal or 500.0,
        food_preference=pet_in.food_preference,
        color_theme=pet_in.color_theme or "#FFD5A8",
        avatar_url=pet_in.avatar_url
    )
    db.add(pet)
    db.commit()
    db.refresh(pet)
    
    # Initialize streaks for the new pet
    get_or_create_streak(db, pet.id)
    
    return pet

@router.get("/{id}", response_model=PetResponse)
def get_pet(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
    return pet

@router.put("/{id}", response_model=PetResponse)
def update_pet(id: int, pet_in: PetUpdate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    update_data = pet_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(pet, key, value)
        
    db.commit()
    db.refresh(pet)
    return pet

@router.delete("/{id}")
def delete_pet(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    db.delete(pet)
    db.commit()
    return {"message": "Pet profile deleted successfully."}

@router.post("/{id}/avatar")
def upload_avatar(id: int, file: UploadFile = File(...), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    # Save file
    file_extension = file.filename.split(".")[-1]
    filename = f"pet_{pet.id}_avatar.{file_extension}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    url = f"/uploads/{filename}"
    pet.avatar_url = url
    db.commit()
    db.refresh(pet)
    
    return {"avatar_url": url}

@router.get("/{id}/checklist")
def get_pet_checklist(id: int, date: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    items = db.query(ChecklistItem).filter(ChecklistItem.pet_id == id, ChecklistItem.date == date).all()
    if not items:
        # Create default items
        defaults = ["Morning Feed 🌅", "Afternoon Feed ☀️", "Evening Feed 🌙", "Hydration Goal 💧", "Playtime & Walk 🎾"]
        items = []
        for d in defaults:
            item = ChecklistItem(pet_id=id, title=d, completed=False, date=date)
            db.add(item)
            items.append(item)
        db.commit()
        for item in items:
            db.refresh(item)
    return items

@router.post("/{id}/checklist")
def add_checklist_item(id: int, title: str, date: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    pet = db.query(Pet).filter(Pet.id == id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    item = ChecklistItem(pet_id=id, title=title, completed=False, date=date)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item

@router.put("/checklist/{item_id}")
def toggle_checklist_item(item_id: int, completed: bool, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.query(ChecklistItem).filter(ChecklistItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Item not found.")
        
    pet = db.query(Pet).filter(Pet.id == item.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    item.completed = completed
    db.commit()
    db.refresh(item)
    return item
