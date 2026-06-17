import httpx
import json
import logging
from typing import List, Dict, Any, Optional
from backend.config import settings

logger = logging.getLogger(__name__)

def _get_headers() -> Dict[str, str]:
    return {
        "x-api-key": settings.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json"
    }

async def _call_claude(prompt: str, system_prompt: Optional[str] = None, json_mode: bool = False) -> str:
    if not settings.ANTHROPIC_API_KEY:
        raise ValueError("Anthropic API key is not configured.")

    url = "https://api.anthropic.com/v1/messages"
    payload = {
        "model": "claude-3-5-sonnet-20240620",
        "max_tokens": 4000 if json_mode else 1000,
        "messages": [{"role": "user", "content": prompt}],
    }
    if system_prompt:
        payload["system"] = system_prompt

    if json_mode:
        # Anthropic doesn't have a direct JSON mode parameter like OpenAI, but we can instruct it
        prompt += "\nReturn ONLY valid JSON. Do not include markdown formatting or commentary."

    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(url, json=payload, headers=_get_headers())
        if response.status_code != 200:
            logger.error(f"Claude API error: {response.status_code} - {response.text}")
            raise Exception(f"Claude API returned status {response.status_code}")
        
        data = response.json()
        return data["content"][0]["text"]


# --- PUBLIC SWAPPABLE API FUNCTIONS ---

async def generate_meal_plan(pet_profile: Dict[str, Any]) -> Dict[str, Any]:
    """
    Generate daily meal plan: Breakfast · Lunch · Dinner · Snacks · Water
    """
    name = pet_profile.get("name", "Pet")
    species = pet_profile.get("species", "Dog")
    breed = pet_profile.get("breed", "Unknown")
    age = pet_profile.get("age", 2)
    weight = pet_profile.get("weight", 10.0)
    allergies = pet_profile.get("allergies", "None")
    conditions = pet_profile.get("medical_conditions", "None")
    pref = pet_profile.get("food_preference", "Dry Food")
    activity = pet_profile.get("activity_level", "Moderate")

    system_prompt = "You are PawFeed's master pet nutritionist. You generate customized healthy meal plans for pets."
    prompt = f"""
    Create a detailed daily meal plan for a pet with the following profile:
    - Name: {name}
    - Species: {species}
    - Breed: {breed}
    - Age: {age} years
    - Weight: {weight} kg
    - Allergies: {allergies}
    - Medical Conditions: {conditions}
    - Food Preference: {pref}
    - Activity Level: {activity}

    Generate a daily plan containing Breakfast, Lunch, Dinner, Snacks, and water goal.
    Return a JSON object matching this structure:
    {{
        "breakfast": {{
            "name": "Meal name",
            "ingredients": ["ingredient 1", "ingredient 2"],
            "nutrition": {{"protein": "15g", "carbs": "25g", "fat": "8g", "calories": "250 kcal"}},
            "time": "Breakfast (8:00 AM)"
        }},
        "lunch": {{
            "name": "Meal name",
            "ingredients": ["ingredient 1"],
            "nutrition": {{"protein": "10g", "carbs": "20g", "fat": "5g", "calories": "180 kcal"}},
            "time": "Lunch (1:00 PM)"
        }},
        "dinner": {{
            "name": "Meal name",
            "ingredients": ["ingredient 1", "ingredient 2"],
            "nutrition": {{"protein": "20g", "carbs": "30g", "fat": "10g", "calories": "300 kcal"}},
            "time": "Dinner (7:00 PM)"
        }},
        "snacks": {{
            "name": "Snack name",
            "ingredients": ["treat"],
            "nutrition": {{"protein": "2g", "carbs": "5g", "fat": "1g", "calories": "40 kcal"}},
            "time": "Snack (4:00 PM)"
        }},
        "water_recommendation": 600.0,
        "calories_total": 770.0
    }}
    """

    try:
        res_text = await _call_claude(prompt, system_prompt, json_mode=True)
        # Parse JSON
        # Clean potential markdown wrapping
        res_text = res_text.strip().replace("```json", "").replace("```", "").strip()
        return json.loads(res_text)
    except Exception as e:
        logger.warning(f"Using fallback meal planner due to: {e}")
        # Fallback dynamic mock generator
        cal_calc = int(weight * 70)  # simple RER approximation
        water_calc = int(weight * 60)
        
        # Adjust for species
        p_factor = 1.2 if species.lower() == "cat" else 1.0
        
        return {
            "breakfast": {
                "name": f"Premium {pref} Starter for {name}",
                "ingredients": ["Turkey Breast" if species.lower() == "cat" else "Boiled Chicken", "Pumpkin Puree", "Oats"],
                "nutrition": {"protein": f"{int(12*p_factor)}g", "carbs": "18g", "fat": "5g", "calories": f"{int(cal_calc*0.35)} kcal"},
                "time": "Breakfast (08:00 AM)"
            },
            "lunch": {
                "name": "Hydration Booster & Kibble",
                "ingredients": ["Dry Kibble", "Bone Broth"],
                "nutrition": {"protein": f"{int(10*p_factor)}g", "carbs": "22g", "fat": "4g", "calories": f"{int(cal_calc*0.25)} kcal"},
                "time": "Lunch (01:00 PM)"
            },
            "dinner": {
                "name": f"Nutri-Balanced {species} Feast",
                "ingredients": ["Salmon Fillet", "Carrot Mash", "Sweet Potato"],
                "nutrition": {"protein": f"{int(16*p_factor)}g", "carbs": "20g", "fat": "6g", "calories": f"{int(cal_calc*0.35)} kcal"},
                "time": "Dinner (07:00 PM)"
            },
            "snacks": {
                "name": "Fresh Crunch Treat",
                "ingredients": ["Apple Slices (no seeds)" if species.lower() == "dog" else "Catnip Treat", "Freeze-dried Liver"],
                "nutrition": {"protein": "3g", "carbs": "4g", "fat": "1g", "calories": f"{int(cal_calc*0.05)} kcal"},
                "time": "Snack (04:30 PM)"
            },
            "water_recommendation": float(water_calc),
            "calories_total": float(cal_calc)
        }


async def analyze_nutrition(meals_today: List[Dict[str, Any]], pet_profile: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analyze today's meals against pet profile and return nutrition insights.
    """
    name = pet_profile.get("name", "Pet")
    species = pet_profile.get("species", "Dog")
    weight = pet_profile.get("weight", 10.0)

    meal_summary = []
    total_cal = 0
    total_water = 0
    for m in meals_today:
        total_cal += m.get("calories", 0)
        total_water += m.get("water_amount", 0)
        meal_summary.append(f"- {m.get('food_type')} ({m.get('portion_size') or '1 portion'}): {m.get('calories', 0)} kcal, {m.get('water_amount', 0)}ml water")

    meal_list_str = "\n".join(meal_summary) if meal_summary else "No meals logged today."
    
    prompt = f"""
    Analyze the daily nutrition for {name}, a {species} weighing {weight}kg.
    Today's Meals Logged:
    {meal_list_str}
    
    Total calories consumed: {total_cal} kcal
    Total water consumed: {total_water} ml (target is {pet_profile.get('water_goal', 500)} ml)

    Provide an assessment. Return a JSON object with:
    {{
        "nutrition_score": 85, (an integer 0-100)
        "insight": "A paragraph summarizing if the food intake is balanced, highlighting any excesses/deficits in hydration or calories, and recommending adjustments."
    }}
    """
    
    try:
        res_text = await _call_claude(prompt, json_mode=True)
        res_text = res_text.strip().replace("```json", "").replace("```", "").strip()
        return json.loads(res_text)
    except Exception as e:
        logger.warning(f"Using fallback nutrition analyzer due to: {e}")
        water_goal = pet_profile.get("water_goal", 500.0)
        water_ratio = min(1.0, total_water / water_goal) if water_goal > 0 else 1.0
        
        # Calculate mock nutrition score
        score = 60
        if total_cal > 0:
            score += 20
        if water_ratio >= 0.8:
            score += 20
        else:
            score += int(20 * water_ratio)
            
        # Generate insight paragraph
        water_status = "perfectly hydrated" if water_ratio >= 0.9 else "slightly dehydrated (needs more fresh water)"
        cal_status = "normal calorie levels" if total_cal > 0 else "low calories (please log their meals!)"
        
        insight = f"Based on today's logs, {name} has consumed {total_cal} kcal and is {water_status}. To optimize {name}'s health, ensure meals contain balanced proteins and fats. If {name} is active, consider adding a healthy protein-rich snack in the afternoon."
        
        return {
            "nutrition_score": score,
            "insight": insight
        }


async def check_symptoms(symptoms: List[str], pet_profile: Dict[str, Any], description: str = "") -> Dict[str, Any]:
    """
    AI Symptom Checker: evaluates list of symptoms and returns potential issues, severity, and advice.
    """
    name = pet_profile.get("name", "Pet")
    species = pet_profile.get("species", "Dog")
    breed = pet_profile.get("breed", "Unknown")
    age = pet_profile.get("age", 2)
    symptoms_str = ", ".join(symptoms)

    prompt = f"""
    The pet {name} is a {age}-year-old {breed} {species}.
    Selected Symptoms: {symptoms_str}
    User Notes/Description: {description}

    Evaluate the severity of these symptoms. 
    Return a JSON object:
    {{
        "possible_issue": "Potential diagnosis or cause (e.g. Mild indigestion, ear infection, dehydration)",
        "severity": "Safe" or "Warning" or "Emergency",
        "care_advice": "Detailed paragraph of home care advice and things to watch out for.",
        "emergency_level": "Low" or "Medium" or "High" or "Immediate Vet"
    }}
    """
    
    try:
        res_text = await _call_claude(prompt, json_mode=True)
        res_text = res_text.strip().replace("```json", "").replace("```", "").strip()
        return json.loads(res_text)
    except Exception as e:
        logger.warning(f"Using fallback symptom checker due to: {e}")
        
        # Fallback rules based on symptoms
        sev = "Warning"
        lvl = "Medium"
        issue = "Mild Gastrointestinal or General Discomfort"
        advice = "Keep a close eye on their appetite and activity. Ensure they have access to fresh water. If symptoms persist for more than 24 hours, or if you notice blood, vomiting, or extreme lethargy, consult your veterinarian immediately."
        
        crit_symptoms = ["vomiting", "diarrhea", "blood", "lethargy", "difficulty breathing", "seizure", "unresponsive"]
        matching_crit = [s for s in symptoms if any(c in s.lower() for c in crit_symptoms)]
        
        if len(matching_crit) >= 2 or any("breathing" in s.lower() or "seizure" in s.lower() for s in symptoms):
            sev = "Emergency"
            lvl = "Immediate Vet"
            issue = "Acute Distress / Potential Emergency Condition"
            advice = "These symptoms can indicate a serious medical situation. Please contact an emergency veterinary clinic immediately. Do not feed any solid food until seen by a professional. Keep the pet calm, warm, and transport them safely."
        elif not symptoms:
            sev = "Safe"
            lvl = "Low"
            issue = "No symptoms selected"
            advice = "Your pet seems to be in a healthy state based on the empty checklist. Continue monitoring their daily eating, drinking, and bathroom habits."
            
        return {
            "possible_issue": issue,
            "severity": sev,
            "care_advice": advice,
            "emergency_level": lvl
        }


async def generate_weekly_report(pet_profile: Dict[str, Any], week_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Weekly AI Report generator. Returns scores (0-100) and an summary paragraph.
    """
    name = pet_profile.get("name", "Pet")
    species = pet_profile.get("species", "Dog")

    prompt = f"""
    Generate a weekly progress report card for {name} ({species}).
    Weekly log data: {json.dumps(week_data)}

    Return a JSON object:
    {{
        "feeding_score": 88, (int)
        "nutrition_score": 85, (int)
        "weight_score": 90, (int)
        "hydration_score": 75, (int)
        "activity_score": 80, (int)
        "overall_health": 84, (int)
        "summary": "Detailed paragraph analyzing this week's progress, highlighting feeding consistency, hydration levels, and weight trends. End with a positive encouragement."
    }}
    """
    
    try:
        res_text = await _call_claude(prompt, json_mode=True)
        res_text = res_text.strip().replace("```json", "").replace("```", "").strip()
        return json.loads(res_text)
    except Exception as e:
        logger.warning(f"Using fallback weekly report due to: {e}")
        
        # Fallback values
        feed_cnt = week_data.get("meals_count", 15)
        water_logged = week_data.get("water_logged", 2000)
        
        f_score = min(100, 50 + feed_cnt * 3)
        h_score = min(100, int(50 + (water_logged / 3500) * 50)) if water_logged > 0 else 40
        w_score = 95
        n_score = int((f_score + h_score) / 2)
        act_score = 80
        overall = int((f_score + n_score + w_score + h_score + act_score) / 5)
        
        summary = f"This week, {name} showed excellent feeding compliance with {feed_cnt} meals logged. Hydration was moderate at {water_logged}ml total. Weight has stabilized in the target range. Keep maintaining this feeding routine to support {name}'s long-term energy and metabolic health!"
        
        return {
            "feeding_score": f_score,
            "nutrition_score": n_score,
            "weight_score": w_score,
            "hydration_score": h_score,
            "activity_score": act_score,
            "overall_health": overall,
            "summary": summary
        }


async def suggest_recipes(pet_profile: Dict[str, Any], preferences: Optional[str] = None) -> List[Dict[str, Any]]:
    """
    Suggest AI-generated healthy homemade recipes tailored for this pet.
    """
    name = pet_profile.get("name", "Pet")
    species = pet_profile.get("species", "Dog")
    conditions = pet_profile.get("medical_conditions", "None")
    allergies = pet_profile.get("allergies", "None")

    prompt = f"""
    Suggest 2 custom homemade food recipes for {name}, a {species} with conditions: '{conditions}' and allergies: '{allergies}'.
    Return a JSON array of recipe objects:
    [
        {{
            "name": "Recipe Name",
            "cook_time": "15 mins",
            "difficulty": "Easy",
            "ingredients": ["ingredient 1", "ingredient 2"],
            "steps": ["step 1", "step 2"],
            "protein": "15g",
            "fiber": "3g",
            "fat": "5g",
            "calories": "150 kcal",
            "benefits": ["Highly Digestible", "Allergy Safe"],
            "frequency": "2-3 times/week",
            "vet_tip": "Serve warm and supervise feeding."
        }}
    ]
    """
    try:
        res_text = await _call_claude(prompt, json_mode=True)
        res_text = res_text.strip().replace("```json", "").replace("```", "").strip()
        return json.loads(res_text)
    except Exception as e:
        logger.warning(f"Using fallback recipe generator due to: {e}")
        
        # Fallback recipes
        if species.lower() == "cat":
            return [
                {
                    "name": f"Gently Steamed Chicken & Salmon Mash",
                    "cook_time": "10 mins",
                    "difficulty": "Easy",
                    "ingredients": ["Skinless chicken breast (80g)", "Salmon fillet (20g)", "Plain pumpkin puree (1 tsp)", "Warm chicken broth (salt-free, 2 tbsp)"],
                    "steps": ["Chop chicken breast and salmon into tiny cubes.", "Steam gently until fully cooked through.", "Transfer to a bowl and mash with a fork.", "Stir in pumpkin puree and warm broth. Let cool to room temp before serving."],
                    "protein": "18g",
                    "fiber": "0.5g",
                    "fat": "4.5g",
                    "calories": "120 kcal",
                    "benefits": ["High protein", "Grain-free", "Rich in Omega-3"],
                    "frequency": "2-4 times a week",
                    "vet_tip": "Cats are obligate carnivores. This protein-dense, low-fat meal is excellent for urinary tract health and muscle support."
                }
            ]
        else:
            return [
                {
                    "name": f"{name}'s Fresh Beef & Sweet Potato Medley",
                    "cook_time": "15 mins",
                    "difficulty": "Easy",
                    "ingredients": ["Lean ground beef (100g)", "Sweet potato, peeled and cubed (50g)", "Frozen green peas (1 tbsp)", "Coconut oil (1/2 tsp)"],
                    "steps": ["Boil sweet potato cubes until soft, then mash.", "In a separate pan, cook ground beef until browned. Drain excess fat.", "Mix beef, mashed sweet potato, and green peas together.", "Stir in coconut oil and let cool completely before serving."],
                    "protein": "22g",
                    "fiber": "2.5g",
                    "fat": "8g",
                    "calories": "210 kcal",
                    "benefits": ["Energy booster", "Rich in vitamins", "Skin & Coat support"],
                    "frequency": "1-3 times a week",
                    "vet_tip": "Sweet potatoes are high in dietary fiber and vitamins. Ensure ground beef is lean to prevent stomach upsets."
                }
            ]


async def generate_daily_tip(pet_profile: Dict[str, Any]) -> str:
    """
    Generate a daily pet health or nutrition tip.
    """
    name = pet_profile.get("name", "Pet")
    species = pet_profile.get("species", "Dog")
    age = pet_profile.get("age", 2)
    breed = pet_profile.get("breed", "Unknown")

    prompt = f"Write a warm, concise daily care/nutrition tip (max 100 characters) for {name}, a {age}-year-old {breed} {species}."
    
    try:
        return await _call_claude(prompt)
    except Exception as e:
        logger.warning(f"Using fallback daily tip due to: {e}")
        tips = {
            "dog": f"Hydration is key! Make sure {name}'s water bowl is washed daily to prevent bacteria.",
            "cat": f"Cats prefer fresh running water. Try a pet water fountain to keep {name} drinking!",
            "fish": f"Overfeeding is the #1 danger for fish. Feed only what {name} can eat in 2 minutes.",
            "rabbit": f"Make sure 80% of {name}'s daily intake is fresh timothy hay for healthy digestion.",
            "bird": f"Fresh leafy greens like spinach or kale are great vitamin boosters for {name}!"
        }
        return tips.get(species.lower(), f"Ensure {name} gets regular play and stimulation to stay happy and active!")


async def chat_response(message: str, pet_context: Dict[str, Any], history: List[Dict[str, str]]) -> str:
    """
    AI Vet Chatbot response.
    """
    name = pet_context.get("name", "Pet")
    species = pet_context.get("species", "Dog")
    breed = pet_context.get("breed", "Unknown")
    age = pet_context.get("age", 2)
    weight = pet_context.get("weight", 10.0)
    allergies = pet_context.get("allergies", "None")
    conditions = pet_context.get("medical_conditions", "None")

    system_prompt = f"""
    You are PawFeed's AI Vet assistant. The user's pet is {name}, 
    a {age}-year-old {breed} {species} weighing {weight}kg.
    Allergies: {allergies}
    Medical Conditions: {conditions}
    
    Be warm, concise, and professional. Explain health issues simply. 
    CRITICAL RULE: Always recommend seeing a real veterinarian for serious, urgent, or chronic health issues.
    """

    # Format history for Claude
    formatted_messages = []
    # Claude messages list should contain alternate user/assistant messages.
    # To keep it simple, we include the conversation history in the prompt.
    history_str = ""
    if history:
        history_str = "\n".join([f"{h['role'].capitalize()}: {h['content']}" for h in history]) + "\n"

    prompt = f"""
    Conversation History:
    {history_str}
    User: {message}
    AI Vet Assistant:
    """
    
    try:
        return await _call_claude(prompt, system_prompt)
    except Exception as e:
        logger.warning(f"Using fallback chat response due to: {e}")
        
        # Simple local keyword matching for fallback chat
        msg = message.lower()
        if "eat" in msg or "food" in msg or "feed" in msg:
            return f"Regarding {name}'s diet, as a {age}-year-old {breed} {species}, it is best to feed high-quality protein-first food. Avoid giving grapes, onions, chocolate, or garlic, which are highly toxic. If you have specific dietary concerns, a vet visit is always safest!"
        elif "water" in msg or "drink" in msg or "hydrate" in msg:
            return f"Hydration is essential for {name}. Make sure fresh water is always available. A general rule is about 50-60ml of water per kg of body weight daily. If {name} is drinking excessively or refusing water, it's worth flagging with a vet."
        elif "symptom" in msg or "sick" in msg or "hurt" in msg or "vomit" in msg or "blood" in msg or "diarrhea" in msg:
            return f"I'm sorry to hear that {name} might be feeling unwell. If {name} is experiencing vomiting, diarrhea, or lethargy, please monitor closely. If there's any blood, difficulty breathing, or severe pain, please take {name} to a real veterinarian or emergency clinic immediately."
        else:
            return f"Hello! I am {name}'s AI Vet Assistant. I see that {name} is a {age}-year-old {breed} {species}. How can I help you today with {name}'s nutrition, behavior, or wellness? (Remember: for any urgent medical concerns, please consult a physical veterinarian!)"
