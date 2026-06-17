from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from backend.database import get_db
from backend.models import Pet, Recipe
from backend.schemas import RecipeResponse, RecipeCreate
from backend.auth_utils import get_current_user
from backend.models import User
from backend.ai import suggest_recipes

router = APIRouter(prefix="/recipes", tags=["recipes"])

@router.get("", response_model=List[RecipeResponse])
def get_recipes(
    animal: Optional[str] = None,
    difficulty: Optional[str] = None,
    cook_time: Optional[str] = None,
    vet_approved: Optional[bool] = None,
    pet_id: Optional[int] = None,
    db: Session = Depends(get_db)
):
    query = db.query(Recipe)
    
    # Show standard preset recipes (pet_id is null) OR custom recipes for the specific pet
    if pet_id:
        query = query.filter((Recipe.pet_id == pet_id) | (Recipe.pet_id.is_(None)))
    else:
        # If no pet, show public presets
        query = query.filter(Recipe.pet_id.is_(None))
        
    if animal:
        # Check case insensitive
        query = query.filter(Recipe.animal.ilike(animal))
        
    if difficulty:
        query = query.filter(Recipe.difficulty.ilike(difficulty))
        
    if cook_time:
        query = query.filter(Recipe.cook_time.ilike(f"%{cook_time}%"))
        
    if vet_approved is not None:
        query = query.filter(Recipe.vet_approved == vet_approved)
        
    return query.order_by(Recipe.id.asc()).all()

@router.get("/{id}", response_model=RecipeResponse)
def get_recipe(id: int, db: Session = Depends(get_db)):
    recipe = db.query(Recipe).filter(Recipe.id == id).first()
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found.")
    return recipe

@router.post("", response_model=RecipeResponse)
def create_recipe(
    recipe_in: RecipeCreate, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # If pet_id is provided, verify ownership
    if recipe_in.pet_id:
        pet = db.query(Pet).filter(Pet.id == recipe_in.pet_id, Pet.user_id == current_user.id).first()
        if not pet:
            raise HTTPException(status_code=403, detail="Not authorized for this pet.")
            
    recipe = Recipe(
        name=recipe_in.name,
        animal=recipe_in.animal,
        age_group=recipe_in.age_group or "Adult",
        meal_type=recipe_in.meal_type or "Dinner",
        cook_time=recipe_in.cook_time or "10 mins",
        difficulty=recipe_in.difficulty or "Easy",
        ingredients=recipe_in.ingredients,
        steps=recipe_in.steps,
        protein=recipe_in.protein,
        fiber=recipe_in.fiber,
        fat=recipe_in.fat,
        calories=recipe_in.calories,
        benefits=recipe_in.benefits,
        frequency=recipe_in.frequency,
        vet_tip=recipe_in.vet_tip,
        vet_approved=recipe_in.vet_approved or False,
        is_custom=True,
        pet_id=recipe_in.pet_id
    )
    db.add(recipe)
    db.commit()
    db.refresh(recipe)
    return recipe

@router.post("/generate", response_model=List[RecipeResponse])
async def generate_ai_recipe(
    pet_id: int, 
    preferences: Optional[str] = None, 
    current_user: User = Depends(get_current_user), 
    db: Session = Depends(get_db)
):
    # Verify pet
    pet = db.query(Pet).filter(Pet.id == pet_id, Pet.user_id == current_user.id).first()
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
    
    # Generate recipes via AI
    recipes_data = await suggest_recipes(pet_profile, preferences)
    
    created_recipes = []
    for r in recipes_data:
        recipe = Recipe(
            name=r.get("name", "Custom Recipe"),
            animal=pet.species,
            age_group="Senior" if (pet.age and pet.age > 8) else ("Puppy/Kitten" if (pet.age and pet.age < 1) else "Adult"),
            meal_type="Dinner",
            cook_time=r.get("cook_time", "15 mins"),
            difficulty=r.get("difficulty", "Easy"),
            ingredients=r.get("ingredients", []),
            steps=r.get("steps", []),
            protein=r.get("protein"),
            fiber=r.get("fiber"),
            fat=r.get("fat"),
            calories=r.get("calories"),
            benefits=r.get("benefits", ["Custom", "AI Generated"]),
            frequency=r.get("frequency", "1-2 times/week"),
            vet_tip=r.get("vet_tip", "Ensure ingredients are cool before serving."),
            vet_approved=True,
            is_custom=True,
            pet_id=pet.id
        )
        db.add(recipe)
        created_recipes.append(recipe)
        
    db.commit()
    for r in created_recipes:
        db.refresh(r)
        
    return created_recipes
