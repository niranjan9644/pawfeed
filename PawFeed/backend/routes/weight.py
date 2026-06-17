import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.models import Pet, WeightEntry
from backend.schemas import WeightCreate, WeightResponse
from backend.auth_utils import get_current_user
from backend.models import User

router = APIRouter(prefix="/weight", tags=["weight"])

@router.get("", response_model=List[WeightResponse])
def get_weights(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    return db.query(WeightEntry).filter(WeightEntry.pet_id == pet_id).order_by(WeightEntry.date.desc()).all()

@router.post("", response_model=WeightResponse)
def create_weight(
    weight_in: WeightCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == weight_in.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    # Log entry
    entry = WeightEntry(
        pet_id=weight_in.pet_id,
        weight=weight_in.weight,
        date=weight_in.date or datetime.datetime.utcnow(),
        note=weight_in.note
    )
    db.add(entry)
    
    # Sync pet profile weight to the latest logged weight!
    pet.weight = weight_in.weight
    
    db.commit()
    db.refresh(entry)
    
    # Generate weight trend analysis and attach in response headers or custom body.
    # Let's see: we can return a JSON with insight. Since weight chart uses Recharts,
    # we can calculate the previous weight.
    prev_entry = db.query(WeightEntry).filter(
        WeightEntry.pet_id == weight_in.pet_id,
        WeightEntry.id != entry.id
    ).order_by(WeightEntry.date.desc()).first()
    
    insight = "First weight logged. Continue tracking to see trends."
    if prev_entry:
        diff = entry.weight - prev_entry.weight
        action = "gained" if diff >= 0 else "lost"
        insight = f"Your pet {action} {abs(diff):.1f}kg compared to last log ({prev_entry.weight:.1f}kg on {prev_entry.date.strftime('%b %d')})."
        # Add a tip based on gain/loss
        if action == "gained" and diff > 0.5:
            insight += " Consider adjusting portion sizes or increasing daily playtime."
        elif action == "lost" and diff > 0.5:
            insight += " Monitor their appetite or check with a vet if this was unintentional."
            
    # Return custom JSON response
    from fastapi.responses import JSONResponse
    return JSONResponse({
        "id": entry.id,
        "pet_id": entry.pet_id,
        "weight": entry.weight,
        "date": entry.date.isoformat() if entry.date else None,
        "note": entry.note,
        "trend_insight": insight
    })

@router.delete("/{id}")
def delete_weight(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    entry = db.query(WeightEntry).filter(WeightEntry.id == id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Weight entry not found.")
        
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == entry.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    db.delete(entry)
    db.commit()
    return {"message": "Weight entry deleted successfully."}
