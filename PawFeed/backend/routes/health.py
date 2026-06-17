from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
import datetime
from backend.database import get_db
from backend.models import Pet, Vaccine, Medication, VetVisit
from backend.schemas import (
    VaccineCreate, VaccineResponse,
    MedicationCreate, MedicationResponse,
    VetVisitCreate, VetVisitResponse
)
from backend.auth_utils import get_current_user
from backend.models import User
from backend.services.streak_service import update_care_streak

router = APIRouter(tags=["health"])

# --- VACCINES ---
@router.get("/vaccines", response_model=List[VaccineResponse])
def get_vaccines(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
    return db.query(Vaccine).filter(Vaccine.pet_id == pet_id).all()

@router.post("/vaccines", response_model=VaccineResponse)
def create_vaccine(
    vaccine_in: VaccineCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    pet = db.query(Pet).filter(Pet.id == vaccine_in.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    vaccine = Vaccine(
        pet_id=vaccine_in.pet_id,
        name=vaccine_in.name,
        date_given=vaccine_in.date_given,
        due_date=vaccine_in.due_date,
        administered_by=vaccine_in.administered_by,
        status=vaccine_in.status or "Pending"
    )
    db.add(vaccine)
    db.commit()
    db.refresh(vaccine)
    
    # Update care streak
    today_str = datetime.date.today().strftime("%Y-%m-%d")
    update_care_streak(db, vaccine.pet_id, today_str)
    
    return vaccine

@router.put("/vaccines/{id}", response_model=VaccineResponse)
def update_vaccine(
    id: int, 
    vaccine_in: VaccineCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    vaccine = db.query(Vaccine).filter(Vaccine.id == id).first()
    if not vaccine:
        raise HTTPException(status_code=404, detail="Vaccine not found.")
        
    pet = db.query(Pet).filter(Pet.id == vaccine.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    vaccine.name = vaccine_in.name
    vaccine.date_given = vaccine_in.date_given
    vaccine.due_date = vaccine_in.due_date
    vaccine.administered_by = vaccine_in.administered_by
    vaccine.status = vaccine_in.status or vaccine.status
    
    db.commit()
    db.refresh(vaccine)
    return vaccine

@router.delete("/vaccines/{id}")
def delete_vaccine(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    vaccine = db.query(Vaccine).filter(Vaccine.id == id).first()
    if not vaccine:
        raise HTTPException(status_code=404, detail="Vaccine not found.")
        
    pet = db.query(Pet).filter(Pet.id == vaccine.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    db.delete(vaccine)
    db.commit()
    return {"message": "Vaccine entry deleted successfully."}


# --- MEDICATIONS ---
@router.get("/medications", response_model=List[MedicationResponse])
def get_medications(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
    return db.query(Medication).filter(Medication.pet_id == pet_id).all()

@router.post("/medications", response_model=MedicationResponse)
def create_medication(
    med_in: MedicationCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    pet = db.query(Pet).filter(Pet.id == med_in.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    med = Medication(
        pet_id=med_in.pet_id,
        name=med_in.name,
        dosage=med_in.dosage,
        schedule=med_in.schedule,
        start_date=med_in.start_date,
        end_date=med_in.end_date,
        frequency=med_in.frequency,
        status=med_in.status or "Active",
        last_taken=med_in.last_taken
    )
    db.add(med)
    db.commit()
    db.refresh(med)
    
    # Update care streak
    today_str = datetime.date.today().strftime("%Y-%m-%d")
    update_care_streak(db, med.pet_id, today_str)
    
    return med

@router.put("/medications/{id}", response_model=MedicationResponse)
def update_medication(
    id: int, 
    med_in: MedicationCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    med = db.query(Medication).filter(Medication.id == id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found.")
        
    pet = db.query(Pet).filter(Pet.id == med.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    med.name = med_in.name
    med.dosage = med_in.dosage
    med.schedule = med_in.schedule
    med.start_date = med_in.start_date
    med.end_date = med_in.end_date
    med.frequency = med_in.frequency
    med.status = med_in.status or med.status
    if med_in.last_taken:
        med.last_taken = med_in.last_taken
        
    db.commit()
    db.refresh(med)
    return med

@router.delete("/medications/{id}")
def delete_medication(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    med = db.query(Medication).filter(Medication.id == id).first()
    if not med:
        raise HTTPException(status_code=404, detail="Medication not found.")
        
    pet = db.query(Pet).filter(Pet.id == med.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    db.delete(med)
    db.commit()
    return {"message": "Medication record deleted successfully."}


# --- VET VISITS ---
@router.get("/vet-visits", response_model=List[VetVisitResponse])
def get_vet_visits(
    pet_id: int, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
    return db.query(VetVisit).filter(VetVisit.pet_id == pet_id).all()

@router.post("/vet-visits", response_model=VetVisitResponse)
def create_vet_visit(
    visit_in: VetVisitCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    pet = db.query(Pet).filter(Pet.id == visit_in.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=404, detail="Pet not found.")
        
    visit = VetVisit(
        pet_id=visit_in.pet_id,
        date=visit_in.date,
        doctor=visit_in.doctor,
        clinic=visit_in.clinic,
        notes=visit_in.notes,
        prescriptions=visit_in.prescriptions
    )
    db.add(visit)
    db.commit()
    db.refresh(visit)
    
    # Update care streak
    today_str = datetime.date.today().strftime("%Y-%m-%d")
    update_care_streak(db, visit.pet_id, today_str)
    
    return visit

@router.put("/vet-visits/{id}", response_model=VetVisitResponse)
def update_vet_visit(
    id: int, 
    visit_in: VetVisitCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    visit = db.query(VetVisit).filter(VetVisit.id == id).first()
    if not visit:
        raise HTTPException(status_code=404, detail="Vet visit record not found.")
        
    pet = db.query(Pet).filter(Pet.id == visit.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    visit.date = visit_in.date
    visit.doctor = visit_in.doctor
    visit.clinic = visit_in.clinic
    visit.notes = visit_in.notes
    visit.prescriptions = visit_in.prescriptions
    
    db.commit()
    db.refresh(visit)
    return visit

@router.delete("/vet-visits/{id}")
def delete_vet_visit(id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    visit = db.query(VetVisit).filter(VetVisit.id == id).first()
    if not visit:
        raise HTTPException(status_code=404, detail="Vet visit record not found.")
        
    pet = db.query(Pet).filter(Pet.id == visit.pet_id, Pet.user_id == current_user.id).first()
    if not pet:
        raise HTTPException(status_code=403, detail="Not authorized.")
        
    db.delete(visit)
    db.commit()
    return {"message": "Vet visit record deleted successfully."}
