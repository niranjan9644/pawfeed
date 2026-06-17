import datetime
from sqlalchemy.orm import Session
from backend.models import Streak, Pet, Meal

def get_or_create_streak(db: Session, pet_id: int) -> Streak:
    streak = db.query(Streak).filter(Streak.pet_id == pet_id).first()
    if not streak:
        streak = Streak(
            pet_id=pet_id,
            feeding_streak=0,
            hydration_streak=0,
            care_streak=0,
            last_feeding_date=None,
            last_hydration_date=None,
            last_care_date=None
        )
        db.add(streak)
        db.commit()
        db.refresh(streak)
    return streak

def update_care_streak(db: Session, pet_id: int, date_str: str) -> Streak:
    """
    Called whenever any activity happens for the pet.
    """
    streak = get_or_create_streak(db, pet_id)
    last_date = streak.last_care_date
    
    if not last_date:
        streak.care_streak = 1
        streak.last_care_date = date_str
    else:
        last_dt = datetime.datetime.strptime(last_date, "%Y-%m-%d").date()
        curr_dt = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
        diff = (curr_dt - last_dt).days
        
        if diff == 1:
            streak.care_streak += 1
            streak.last_care_date = date_str
        elif diff > 1:
            streak.care_streak = 1
            streak.last_care_date = date_str
        # If diff == 0, already logged today, streak stays the same
        
    db.commit()
    db.refresh(streak)
    return streak

def update_feeding_streak(db: Session, pet_id: int, date_str: str) -> Streak:
    """
    Called when a meal is logged.
    """
    streak = get_or_create_streak(db, pet_id)
    last_date = streak.last_feeding_date
    
    if not last_date:
        streak.feeding_streak = 1
        streak.last_feeding_date = date_str
    else:
        last_dt = datetime.datetime.strptime(last_date, "%Y-%m-%d").date()
        curr_dt = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
        diff = (curr_dt - last_dt).days
        
        if diff == 1:
            streak.feeding_streak += 1
            streak.last_feeding_date = date_str
        elif diff > 1:
            streak.feeding_streak = 1
            streak.last_feeding_date = date_str
            
    db.commit()
    db.refresh(streak)
    return streak

def update_hydration_streak(db: Session, pet_id: int, date_str: str, water_goal: float, water_today: float) -> Streak:
    """
    Called when water intake changes. If water_today meets water_goal, streak is evaluated.
    """
    streak = get_or_create_streak(db, pet_id)
    
    if water_today < water_goal:
        return streak  # Goal not met yet
        
    last_date = streak.last_hydration_date
    
    if not last_date:
        streak.hydration_streak = 1
        streak.last_hydration_date = date_str
    else:
        last_dt = datetime.datetime.strptime(last_date, "%Y-%m-%d").date()
        curr_dt = datetime.datetime.strptime(date_str, "%Y-%m-%d").date()
        diff = (curr_dt - last_dt).days
        
        if diff == 1:
            streak.hydration_streak += 1
            streak.last_hydration_date = date_str
        elif diff > 1:
            streak.hydration_streak = 1
            streak.last_hydration_date = date_str
            
    db.commit()
    db.refresh(streak)
    return streak

def check_and_decay_streaks(db: Session, pet_id: int, today_str: str) -> Streak:
    """
    Decays streaks (resets to 0) if last activity was more than 1 day ago.
    """
    streak = get_or_create_streak(db, pet_id)
    curr_dt = datetime.datetime.strptime(today_str, "%Y-%m-%d").date()
    
    # Check feeding
    if streak.last_feeding_date:
        last_dt = datetime.datetime.strptime(streak.last_feeding_date, "%Y-%m-%d").date()
        if (curr_dt - last_dt).days > 1:
            streak.feeding_streak = 0
            
    # Check hydration
    if streak.last_hydration_date:
        last_dt = datetime.datetime.strptime(streak.last_hydration_date, "%Y-%m-%d").date()
        if (curr_dt - last_dt).days > 1:
            streak.hydration_streak = 0
            
    # Check care
    if streak.last_care_date:
        last_dt = datetime.datetime.strptime(streak.last_care_date, "%Y-%m-%d").date()
        if (curr_dt - last_dt).days > 1:
            streak.care_streak = 0
            
    db.commit()
    db.refresh(streak)
    return streak
