import os
import uuid
from datetime import datetime, timedelta
from typing import Optional, List
from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pymongo import MongoClient
import bcrypt
import jwt
from bson import ObjectId

# Initialize FastAPI app
app = FastAPI()

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
MONGO_URL = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = MongoClient(MONGO_URL)
db = client.gaming_forum

# Collections
users_collection = db.users
games_collection = db.games
topics_collection = db.topics
posts_collection = db.posts
inventory_collection = db.inventory

# JWT settings
SECRET_KEY = "your-secret-key-here"
ALGORITHM = "HS256"
security = HTTPBearer()

# Pydantic models
class UserRegister(BaseModel):
    username: str
    email: str
    password: str
    
class UserLogin(BaseModel):
    username: str
    password: str

class Topic(BaseModel):
    title: str
    content: str
    game_id: str
    subtopic: str

class Post(BaseModel):
    topic_id: str
    content: str

class InventoryItem(BaseModel):
    game_name: str
    item_name: str
    description: str
    rarity: str
    image: Optional[str] = None  # Base64 encoded image

# Helper functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = users_collection.find_one({"user_id": user_id})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Initialize demo data
def init_demo_data():
    if games_collection.count_documents({}) == 0:
        games = [
            {"game_id": "knight_online", "name": "Knight Online", "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"]},
            {"game_id": "rise_online", "name": "Rise Online", "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"]},
            {"game_id": "valorant", "name": "Valorant", "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"]},
            {"game_id": "cs2", "name": "CS2", "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"]},
            {"game_id": "steam", "name": "Steam", "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"]}
        ]
        games_collection.insert_many(games)
        
        # Demo topics and posts
        demo_topics = [
            {
                "topic_id": str(uuid.uuid4()),
                "game_id": "knight_online",
                "subtopic": "Pazar Alanı",
                "title": "Efsanevi Kılıç Satılık",
                "content": "Nadir bulunan +15 Excalibur satılık. İlgilenenler mesaj atsın.",
                "author": "admin",
                "created_at": datetime.utcnow(),
                "replies": []
            },
            {
                "topic_id": str(uuid.uuid4()),
                "game_id": "valorant", 
                "subtopic": "Rehberler",
                "title": "Valorant İpuçları - Yeni Başlayanlar İçin",
                "content": "Valorant'ta başarılı olmak için temel ipuçları ve stratejiler.",
                "author": "admin",
                "created_at": datetime.utcnow(),
                "replies": []
            },
            {
                "topic_id": str(uuid.uuid4()),
                "game_id": "cs2",
                "subtopic": "Serverlar",
                "title": "En İyi CS2 Serverleri",
                "content": "Türkiye'deki en kaliteli CS2 serverlerinin listesi ve özellikleri.",
                "author": "admin", 
                "created_at": datetime.utcnow(),
                "replies": []
            }
        ]
        
        for topic in demo_topics:
            topics_collection.insert_one(topic)

# Auth routes
@app.post("/api/auth/register")
async def register(user: UserRegister):
    if users_collection.find_one({"username": user.username}):
        raise HTTPException(status_code=400, detail="Username already exists")
    
    if users_collection.find_one({"email": user.email}):
        raise HTTPException(status_code=400, detail="Email already exists")
    
    user_id = str(uuid.uuid4())
    hashed_password = hash_password(user.password)
    
    new_user = {
        "user_id": user_id,
        "username": user.username,
        "email": user.email,
        "password": hashed_password,
        "role": "user",
        "created_at": datetime.utcnow(),
        "games": [],
        "inventory": []
    }
    
    users_collection.insert_one(new_user)
    token = create_token({"user_id": user_id})
    
    return {"token": token, "user": {"user_id": user_id, "username": user.username, "role": "user"}}

@app.post("/api/auth/login")
async def login(user: UserLogin):
    db_user = users_collection.find_one({"username": user.username})
    if not db_user or not verify_password(user.password, db_user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token({"user_id": db_user["user_id"]})
    return {"token": token, "user": {"user_id": db_user["user_id"], "username": db_user["username"], "role": db_user["role"]}}

# Game routes
@app.get("/api/games")
async def get_games():
    games = list(games_collection.find({}, {"_id": 0}))
    return games

@app.get("/api/games/{game_id}/topics")
async def get_game_topics(game_id: str, subtopic: Optional[str] = None):
    query = {"game_id": game_id}
    if subtopic:
        query["subtopic"] = subtopic
    
    topics = list(topics_collection.find(query, {"_id": 0}).sort("created_at", -1))
    return topics

# Topic routes
@app.post("/api/topics")
async def create_topic(topic: Topic, current_user = Depends(verify_token)):
    topic_id = str(uuid.uuid4())
    new_topic = {
        "topic_id": topic_id,
        "game_id": topic.game_id,
        "subtopic": topic.subtopic,
        "title": topic.title,
        "content": topic.content,
        "author": current_user["username"],
        "created_at": datetime.utcnow(),
        "replies": []
    }
    
    topics_collection.insert_one(new_topic)
    return {"message": "Topic created successfully", "topic_id": topic_id}

@app.get("/api/topics/{topic_id}")
async def get_topic(topic_id: str):
    topic = topics_collection.find_one({"topic_id": topic_id}, {"_id": 0})
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    return topic

@app.post("/api/topics/{topic_id}/reply")
async def reply_to_topic(topic_id: str, post: Post, current_user = Depends(verify_token)):
    topic = topics_collection.find_one({"topic_id": topic_id})
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    
    reply = {
        "reply_id": str(uuid.uuid4()),
        "content": post.content,
        "author": current_user["username"],
        "created_at": datetime.utcnow()
    }
    
    topics_collection.update_one(
        {"topic_id": topic_id},
        {"$push": {"replies": reply}}
    )
    
    return {"message": "Reply added successfully"}

# User profile routes
@app.get("/api/profile")
async def get_profile(current_user = Depends(verify_token)):
    user_data = {
        "user_id": current_user["user_id"],
        "username": current_user["username"],
        "email": current_user["email"],
        "games": current_user.get("games", []),
        "inventory": current_user.get("inventory", [])
    }
    return user_data

@app.post("/api/profile/inventory")
async def add_inventory_item(item: InventoryItem, current_user = Depends(verify_token)):
    item_data = {
        "item_id": str(uuid.uuid4()),
        "game_name": item.game_name,
        "item_name": item.item_name,
        "description": item.description,
        "rarity": item.rarity,
        "added_at": datetime.utcnow()
    }
    
    users_collection.update_one(
        {"user_id": current_user["user_id"]},
        {"$push": {"inventory": item_data}}
    )
    
    return {"message": "Item added to inventory"}

@app.delete("/api/profile/inventory/{item_id}")
async def remove_inventory_item(item_id: str, current_user = Depends(verify_token)):
    users_collection.update_one(
        {"user_id": current_user["user_id"]},
        {"$pull": {"inventory": {"item_id": item_id}}}
    )
    return {"message": "Item removed from inventory"}

# Admin routes
@app.delete("/api/admin/topics/{topic_id}")
async def delete_topic(topic_id: str, current_user = Depends(verify_token)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    result = topics_collection.delete_one({"topic_id": topic_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Topic not found")
    
    return {"message": "Topic deleted successfully"}

@app.get("/api/admin/users")
async def get_all_users(current_user = Depends(verify_token)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = list(users_collection.find({}, {"_id": 0, "password": 0}))
    return users

# Initialize demo data on startup
@app.on_event("startup")
async def startup_event():
    init_demo_data()
    
    # Create admin user if not exists
    if not users_collection.find_one({"username": "admin"}):
        admin_user = {
            "user_id": str(uuid.uuid4()),
            "username": "admin",
            "email": "admin@forum.com",
            "password": hash_password("admin123"),
            "role": "admin",
            "created_at": datetime.utcnow(),
            "games": [],
            "inventory": []
        }
        users_collection.insert_one(admin_user)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)