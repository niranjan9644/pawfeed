from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.models import Pet, Expense
from backend.schemas import ExpenseCreate, ExpenseResponse
from backend.auth_utils import get_current_user
from backend.models import User

router = APIRouter(prefix="/expenses", tags=["expenses"])

@router.get("", response_model=List[ExpenseResponse])
def get_expenses(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
    return db.query(Expense).filter(Expense.pet_id == pet_id).order_by(Expense.date.desc()).all()

@router.post("", response_model=ExpenseResponse)
def create_expense(
    expense_in: ExpenseCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    pet = db.query(Pet).filter(Pet.id == expense_in.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    expense = Expense(
        pet_id=expense_in.pet_id,
        category=expense_in.category,
        amount=expense_in.amount,
        date=expense_in.date,
        description=expense_in.description
    )
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense

@router.delete("/{id}")
def delete_expense(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    expense = db.query(Expense).filter(Expense.id == id).first()
    if not expense:
        raise HTTPException(status_code=404, detail="Expense record not found.")
        
    pet = db.query(Pet).filter(Pet.id == expense.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    db.delete(expense)
    db.commit()
    return {"message": "Expense record deleted successfully."}
