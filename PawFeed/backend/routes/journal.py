import os
import shutil
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.models import Pet, JournalEntry
from backend.schemas import JournalCreate, JournalResponse
from backend.auth_utils import get_current_user
from backend.models import User
from backend.services.streak_service import update_care_streak
import datetime

router = APIRouter(prefix="/journal", tags=["journal"])

UPLOAD_DIR = "uploads"
if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

@router.get("", response_model=List[JournalResponse])
def get_journals(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
    return db.query(JournalEntry).filter(JournalEntry.pet_id == pet_id).order_by(JournalEntry.date.desc()).all()

@router.post("", response_model=JournalResponse)
def create_journal(
    journal_in: JournalCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    pet = db.query(Pet).filter(Pet.id == journal_in.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    journal = JournalEntry(
        pet_id=journal_in.pet_id,
        title=journal_in.title,
        notes=journal_in.notes,
        mood=journal_in.mood,
        date=journal_in.date,
        photo_url=journal_in.photo_url
    )
    db.add(journal)
    db.commit()
    db.refresh(journal)
    
    # Update care streak
    today_str = datetime.date.today().strftime("%Y-%m-%d")
    update_care_streak(db, journal.pet_id, today_str)
    
    return journal

@router.post("/{id}/photo")
def upload_journal_photo(
    id: int, 
    file: UploadFile = File(...), 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    journal = db.query(JournalEntry).filter(JournalEntry.id == id).first()
    if not journal:
        raise HTTPException(status_code=404, detail="Journal entry not found.")
        
    pet = db.query(Pet).filter(Pet.id == journal.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    # Save file
    file_extension = file.filename.split(".")[-1]
    filename = f"journal_{journal.id}_photo.{file_extension}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    
    with open(filepath, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    url = f"/uploads/{filename}"
    journal.photo_url = url
    db.commit()
    db.refresh(journal)
    
    return {"photo_url": url}

@router.delete("/{id}")
def delete_journal(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    journal = db.query(JournalEntry).filter(JournalEntry.id == id).first()
    if not journal:
        raise HTTPException(status_code=404, detail="Journal entry not found.")
        
    pet = db.query(Pet).filter(Pet.id == journal.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    db.delete(journal)
    db.commit()
    return {"message": "Journal entry deleted successfully."}
