from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.models import Pet, StockItem
from backend.schemas import StockCreate, StockResponse
from backend.auth_utils import get_current_user
from backend.models import User

router = APIRouter(prefix="/stock", tags=["stock"])

@router.get("", response_model=List[StockResponse])
def get_stocks(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
    return db.query(StockItem).filter(StockItem.pet_id == pet_id).all()

@router.post("", response_model=StockResponse)
def create_stock(
    stock_in: StockCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    pet = db.query(Pet).filter(Pet.id == stock_in.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    stock = StockItem(
        pet_id=stock_in.pet_id,
        name=stock_in.name,
        type=stock_in.type or "Food",
        quantity=stock_in.quantity,
        unit=stock_in.unit or "g",
        low_stock_threshold=stock_in.low_stock_threshold or 100.0,
        portion_decrement=stock_in.portion_decrement or 0.0
    )
    db.add(stock)
    db.commit()
    db.refresh(stock)
    return stock

@router.put("/{id}", response_model=StockResponse)
def update_stock(
    id: int, 
    stock_in: StockCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    stock = db.query(StockItem).filter(StockItem.id == id).first()
    if not stock:
        raise HTTPException(status_code=404, detail="Stock item not found.")
        
    pet = db.query(Pet).filter(Pet.id == stock.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    stock.name = stock_in.name
    stock.type = stock_in.type or stock.type
    stock.quantity = stock_in.quantity
    stock.unit = stock_in.unit or stock.unit
    stock.low_stock_threshold = stock_in.low_stock_threshold or stock.low_stock_threshold
    stock.portion_decrement = stock_in.portion_decrement or stock.portion_decrement
    
    db.commit()
    db.refresh(stock)
    return stock

@router.delete("/{id}")
def delete_stock(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    stock = db.query(StockItem).filter(StockItem.id == id).first()
    if not stock:
        raise HTTPException(status_code=404, detail="Stock item not found.")
        
    pet = db.query(Pet).filter(Pet.id == stock.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    db.delete(stock)
    db.commit()
    return {"message": "Stock item deleted successfully."}

@router.post("/{id}/use")
def use_stock(
    id: int, 
    amount: Optional[float] = None, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    stock = db.query(StockItem).filter(StockItem.id == id).first()
    if not stock:
        raise HTTPException(status_code=404, detail="Stock item not found.")
        
    pet = db.query(Pet).filter(Pet.id == stock.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    use_amount = amount if amount is not None else stock.portion_decrement
    if not use_amount:
        use_amount = 0.0
        
    stock.quantity = max(0.0, stock.quantity - use_amount)
    db.commit()
    db.refresh(stock)
    
    low_stock = stock.quantity <= stock.low_stock_threshold
    return {
        "id": stock.id,
        "name": stock.name,
        "remaining_quantity": stock.quantity,
        "unit": stock.unit,
        "low_stock_warning": low_stock,
        "message": f"Deducted {use_amount}{stock.unit} from {stock.name}." + 
                   (f" Low stock alert: {stock.quantity}{stock.unit} remaining!" if low_stock else "")
    }
