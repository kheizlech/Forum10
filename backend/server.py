import os
import uuid
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Set
from fastapi import FastAPI, HTTPException, Depends, status, WebSocket, WebSocketDisconnect
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from pymongo import MongoClient
import bcrypt
import jwt
from bson import ObjectId
import json
import asyncio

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
messages_collection = db.messages
notifications_collection = db.notifications
settings_collection = db.settings
popular_categories_config_collection = db.popular_categories_config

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
    sub_subtopic: Optional[str] = None  # Alt konu
    image: Optional[str] = None  # Base64 encoded image

class Post(BaseModel):
    content: str

class Reply(BaseModel):
    content: str

class InventoryItem(BaseModel):
    game_name: str
    item_name: str
    description: str
    rarity: str
    image: Optional[str] = None  # Base64 encoded image

class GameModel(BaseModel):
    game_id: str
    name: str
    image: Optional[str] = None  # Image URL
    description: Optional[str] = None
    grid_order: Optional[int] = 0

# Messaging Models
class MessageCreate(BaseModel):
    recipient_id: str
    content: str
    image: Optional[str] = None  # Base64 encoded image

class MessageResponse(BaseModel):
    message_id: str
    sender_id: str
    recipient_id: str
    content: str
    image: Optional[str] = None
    timestamp: str
    read: bool

class ConversationResponse(BaseModel):
    user_id: str
    username: str
    last_message: Optional[str] = None
    last_message_time: Optional[str] = None
    unread_count: int = 0
    online: bool = False

# Popular Categories Models
class PopularCategoryAdd(BaseModel):
    game_id: str
    category: str
    sub_category: Optional[str] = None
    category_type: str  # "subtopic" or "sub_subtopic"

class PopularCategoryResponse(BaseModel):
    id: str
    game_id: str
    game_name: str
    game_image: Optional[str] = None
    category: str
    sub_category: Optional[str] = None
    category_type: str
    display_name: str
    topic_count: int
    display_order: int
    created_at: str

class PopularCategoryOrderUpdate(BaseModel):
    category_orders: List[Dict]  # List of {"id": str, "order": int}


# WebSocket Connection Manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.online_users: Set[str] = set()

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self.online_users.add(user_id)
        # Broadcast online status update
        await self.broadcast_online_status()

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        if user_id in self.online_users:
            self.online_users.remove(user_id)

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_text(json.dumps(message))
                return True
            except:
                await self.disconnect_user(user_id)
        return False

    async def broadcast_online_status(self):
        online_list = list(self.online_users)
        message = {
            "type": "online_users",
            "users": online_list
        }
        for user_id in list(self.active_connections.keys()):
            try:
                await self.active_connections[user_id].send_text(json.dumps(message))
            except:
                await self.disconnect_user(user_id)

    async def disconnect_user(self, user_id: str):
        self.disconnect(user_id)
        await self.broadcast_online_status()

manager = ConnectionManager()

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

async def verify_websocket_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            return None
        
        user = users_collection.find_one({"user_id": user_id})
        return user
    except jwt.PyJWTError:
        return None

# Initialize demo data
def init_demo_data():
    # Veritabanını temizle ve yeniden oluştur
    games_collection.delete_many({})
    topics_collection.delete_many({})
    
    # Alt konular tanımı
    sub_subtopics = {
        "Pazar Alanı": ["Silah Satışı", "Zırh Satışı", "Aksesuar Satışı", "Takas Köşesi", "Müzayede"],
        "Karakter": ["Stat Rehberi", "Class Karşılaştırma", "Build Önerileri", "Level Rehberi", "PvP Taktikleri"],
        "Serverlar": ["Server Karşılaştırma", "Etkinlikler", "Guild Reklamları", "Server Haberleri", "Transfer"],
        "Rehberler": ["Başlangıç Rehberi", "Profesyonel Rehberler", "Boss Rehberi", "Quest Rehberi", "Item Rehberi"],
        "Duyurular": ["Resmi Duyurular", "Güncelleme Notları", "Etkinlik Duyuruları", "Bakım Bildirimleri", "Topluluk"]
    }
    
    games = [
        {
            "game_id": "knight_online", 
            "name": "Knight Online", 
            "image": "https://images.unsplash.com/photo-1727449323072-069009f3ed0c",
            "description": "Efsanevi MMORPG oyunu",
            "grid_order": 1,
            "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"],
            "sub_subtopics": sub_subtopics
        },
        {
            "game_id": "rise_online", 
            "name": "Rise Online", 
            "image": "https://images.unsplash.com/photo-1734122373993-36745ac6b688",
            "description": "Türk yapımı MMORPG",
            "grid_order": 2,
            "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"],
            "sub_subtopics": sub_subtopics
        },
        {
            "game_id": "valorant", 
            "name": "Valorant", 
            "image": "https://images.unsplash.com/photo-1732631486871-267980e49951",
            "description": "Taktiksel FPS oyunu",
            "grid_order": 3,
            "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"],
            "sub_subtopics": sub_subtopics
        },
        {
            "game_id": "cs2", 
            "name": "CS2", 
            "image": "https://images.unsplash.com/photo-1725274062163-ae32eb94087c",
            "description": "Counter-Strike 2",
            "grid_order": 4,
            "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"],
            "sub_subtopics": sub_subtopics
        },
        {
            "game_id": "steam", 
            "name": "Steam", 
            "image": "https://images.unsplash.com/photo-1593305841991-05c297ba4575",
            "description": "Steam Oyun Platformu",
            "grid_order": 5,
            "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"],
            "sub_subtopics": sub_subtopics
        }
    ]
    games_collection.insert_many(games)
    
    # Enhanced demo topics - 5 topics per game
    demo_topics = [
        # Knight Online Topics
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "knight_online",
            "subtopic": "Pazar Alanı",
            "sub_subtopic": "Silah Satışı",
            "title": "Efsanevi Kılıç Satılık - +15 Excalibur",
            "content": "Nadir bulunan +15 Excalibur satılık. Mükemmel stats ve güçlendirme. İlgilenenler mesaj atsın. Ciddi alıcılar için indirim.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": [
                {
                    "reply_id": str(uuid.uuid4()),
                    "content": "Fiyat ne kadar? Serverım Cypher.",
                    "author": "KnightMaster",
                    "created_at": datetime.utcnow()
                }
            ]
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "knight_online",
            "subtopic": "Karakter",
            "sub_subtopic": "Class Karşılaştırma",
            "title": "Warrior vs Rogue - Hangisi Daha Güçlü?",
            "content": "PvP'de hangi class daha avantajlı? Deneyimlerinizi paylaşalım. Ben warrior oynuyorum ama rogue'lar çok hızlı.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "knight_online",
            "subtopic": "Serverlar",
            "sub_subtopic": "Server Karşılaştırma",
            "title": "En Aktif Server Hangisi? 2024 Güncel",
            "content": "Yeni başlayacağım, hangi serverde daha çok Türk oyuncu var? Cypher, Degon, Pathos hangisi önerirsiniz?",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "knight_online",
            "subtopic": "Rehberler",
            "sub_subtopic": "Başlangıç Rehberi",
            "title": "Yeni Başlayanlar İçin KO Rehberi",
            "content": "Knight Online'a yeni başlayanlar için temel ipuçları. Hangi class seçmeli, nasıl level kasılır, itemler nasıl güçlendirilir.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "knight_online",
            "subtopic": "Duyurular",
            "title": "Yeni Güncelleme - Pet Sistemi Geldi!",
            "content": "Knight Online'a yeni pet sistemi eklendi. Artık savaşta size yardımcı olacak evcil hayvanlar edinebilirsiniz!",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        
        # Rise Online Topics
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "rise_online",
            "subtopic": "Pazar Alanı",
            "title": "Ejderha Zırhı Set Takımı Satılık",
            "content": "Tam set ejderha zırhı satılık. Tüm parçalar +12. Ateş direnci yüksek. ROL ile değişim de olur.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "rise_online",
            "subtopic": "Karakter",
            "title": "Büyücü Skill Build Önerisi",
            "content": "80 level büyücü için en iyi skill dağılımı nedir? Ateş mi buz mu daha güçlü? Tavsiyelerinizi bekliyorum.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "rise_online",
            "subtopic": "Serverlar",
            "title": "Türkiye Serverları Durumu",
            "content": "Hangi serverde oynuyorsunuz? Population nasıl? Yeni server açılacak mı diye bir bilginiz var mı?",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "rise_online",
            "subtopic": "Rehberler",
            "title": "Para Kazanma Yolları - ROL Farming",
            "content": "Rise Online'da hızlı para kazanmanın yolları. Hangi moblar daha karlı? Craft mi farming mi?",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "rise_online",
            "subtopic": "Duyurular",
            "title": "Büyük Etkinlik - Çifte EXP Haftası",
            "content": "Bu hafta tüm serverlar için çifte deneyim etkinliği! Ayrıca özel dungeon'lar açık. Kaçırmayın!",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        
        # Valorant Topics
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "valorant",
            "subtopic": "Pazar Alanı",
            "title": "Elderflame Vandal Skin Satılık",
            "content": "Elderflame Vandal skin satılık hesap. Tüm animasyonlar mevcut. Güvenilir satıcı, referanslarım var.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "valorant",
            "subtopic": "Karakter",
            "title": "En İyi Agent Seçimi - 2024 Meta",
            "content": "Ranked oyunlar için hangi agent'lar meta? Jett mi Reyna mı? Controller olarak Omen mi Viper mi daha iyi?",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "valorant",
            "subtopic": "Serverlar",
            "title": "Ping Sorunu - İstanbul Server",
            "content": "İstanbul serverında ping yükselmeleri var mı sizde de? Almanya serverı daha stabil gibi. Deneyimleriniz nedir?",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "valorant",
            "subtopic": "Rehberler",
            "title": "Aim Geliştirme Teknikleri",
            "content": "Valorant'ta aim nasıl geliştirilir? Hangi aim trainer'lar önerirsiniz? Sens ayarları nasıl olmalı?",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "valorant",
            "subtopic": "Duyurular",
            "title": "Yeni Episode 8 Çıktı - Yenilikler",
            "content": "Valorant Episode 8 ile gelen yenilikler: Yeni harita, agent değişiklikleri ve skin koleksiyonu!",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        
        # CS2 Topics
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "cs2",
            "subtopic": "Pazar Alanı",
            "title": "AK-47 Redline Skin Takası",
            "content": "AK-47 Redline (Field-Tested) takası için önerilerinizi bekliyorum. AWP Dragon Lore ile değişim olur mu?",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "cs2",
            "subtopic": "Karakter",
            "title": "CS2'de En İyi Crosshair Ayarları",
            "content": "Counter-Strike 2'de optimal crosshair ayarları neler? Pro oyuncuların ayarlarını paylaşalım.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "cs2",
            "subtopic": "Serverlar",
            "title": "Türk Serverları ve Ping Optimizasyonu",
            "content": "CS2 Türk serverları nasıl? Faceit mi MM mi daha iyi? Ping optimize etmek için tavsiyeler.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "cs2",
            "subtopic": "Rehberler",
            "title": "Smoke Atmayı Öğrenin - Mirage Rehberi",
            "content": "Mirage haritasında kritik smoke pozisyonları. A site ve B site için temel smoke atışları.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "cs2",
            "subtopic": "Duyurular",
            "title": "Yeni Güncelleme - Anti-Cheat İyileştirme",
            "content": "CS2 yeni güncellemesi ile VAC sistemi güçlendirildi. Cheater'lara karşı daha etkili koruma!",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        
        # Steam Topics
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "steam",
            "subtopic": "Pazar Alanı",
            "title": "Steam Wallet Kodu Satılık - %10 İndirim",
            "content": "50 TL Steam cüzdan kodu satılık. Güvenilir satışlar, anında teslimat. PayPal ve havale kabul edilir.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "steam",
            "subtopic": "Karakter",
            "title": "Steam Profil Seviyesi Nasıl Yükseltilir?",
            "content": "Steam level'ı artırmanın faydaları neler? Badge craft etmek mi kartları satmak mı daha karlı?",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "steam",
            "subtopic": "Serverlar",
            "title": "Steam Türkiye Fiyat Politikası",
            "content": "Steam'in Türkiye'deki fiyat ayarlamaları hakkında ne düşünüyorsunuz? Regional pricing adil mi?",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "steam",
            "subtopic": "Rehberler",
            "title": "Kış İndirimleri İçin Tavsiyeler",
            "content": "Steam kış indirimlerinde hangi oyunları almalı? En iyi fırsat hangi oyunlarda? Wishlist nasıl optimize edilir?",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        },
        {
            "topic_id": str(uuid.uuid4()),
            "game_id": "steam",
            "subtopic": "Duyurular",
            "title": "Steam Deck Türkiye'ye Geliyor!",
            "content": "Steam Deck resmi olarak Türkiye'de satışa çıkacak! Ön sipariş tarihleri ve fiyat bilgileri.",
            "author": "admin",
            "created_at": datetime.utcnow(),
            "replies": []
        }
    ]
    
    # Clear existing topics and insert new ones
    topics_collection.delete_many({})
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

# Forum istatistikleri endpoint'i
@app.get("/api/forum-stats")
async def get_forum_stats():
    """Forum istatistiklerini getir"""
    try:
        # Toplam kullanıcı sayısı
        total_users = users_collection.count_documents({})
        
        # Toplam konu sayısı
        total_topics = topics_collection.count_documents({})
        
        # Toplam yanıt sayısı (tüm konulardaki replies)
        pipeline = [
            {"$match": {"replies": {"$exists": True}}},
            {"$project": {"reply_count": {"$size": "$replies"}}},
            {"$group": {"_id": None, "total_replies": {"$sum": "$reply_count"}}}
        ]
        reply_result = list(topics_collection.aggregate(pipeline))
        total_replies = reply_result[0]["total_replies"] if reply_result else 0
        
        # Çevrimiçi kullanıcı sayısı (aktif WebSocket bağlantıları)
        online_users = len(manager.active_connections)
        
        # En son kayıt olan kullanıcı
        latest_user = users_collection.find_one({}, {"_id": 0, "password": 0}, sort=[("created_at", -1)])
        if not latest_user:
            # Eğer created_at yoksa, username'e göre son kullanıcıyı al
            latest_user = users_collection.find_one({}, {"_id": 0, "password": 0})
        
        # En aktif oyun (en çok konuya sahip)
        topic_counts = list(topics_collection.aggregate([
            {"$group": {"_id": "$game_id", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 1}
        ]))
        
        most_active_game = None
        if topic_counts:
            game_id = topic_counts[0]["_id"]
            game = games_collection.find_one({"game_id": game_id}, {"_id": 0})
            if game:
                most_active_game = {
                    "name": game["name"],
                    "topic_count": topic_counts[0]["count"]
                }
        
        # Bugün oluşturulan konular
        today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
        topics_today = topics_collection.count_documents({
            "created_at": {"$gte": today.isoformat()}
        })
        
        return {
            "total_users": total_users,
            "total_topics": total_topics,
            "total_replies": total_replies,
            "online_users": online_users,
            "latest_user": latest_user,
            "most_active_game": most_active_game,
            "topics_today": topics_today,
            "last_updated": datetime.now().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"İstatistikler yüklenirken hata: {str(e)}")

# Alt konuları getiren yeni endpoint
@app.get("/api/games/{game_id}/subtopics/{subtopic}/sub-subtopics")
async def get_sub_subtopics(game_id: str, subtopic: str):
    game = games_collection.find_one({"game_id": game_id}, {"_id": 0})
    if not game or "sub_subtopics" not in game:
        return []
    
    return game["sub_subtopics"].get(subtopic, [])

@app.get("/api/games/{game_id}/topics")
async def get_game_topics(game_id: str, subtopic: Optional[str] = None, sub_subtopic: Optional[str] = None):
    query = {"game_id": game_id}
    if subtopic:
        query["subtopic"] = subtopic
    if sub_subtopic:
        query["sub_subtopic"] = sub_subtopic
    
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
        "sub_subtopic": topic.sub_subtopic,  # Alt konu desteği
        "title": topic.title,
        "content": topic.content,
        "image": topic.image,  # Add image support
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
async def reply_to_topic(topic_id: str, reply: Reply, current_user = Depends(verify_token)):
    topic = topics_collection.find_one({"topic_id": topic_id})
    if not topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    
    reply_data = {
        "reply_id": str(uuid.uuid4()),
        "content": reply.content,
        "author": current_user["username"],
        "created_at": datetime.utcnow()
    }
    
    topics_collection.update_one(
        {"topic_id": topic_id},
        {"$push": {"replies": reply_data}}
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
        "image": item.image,  # Base64 image
        "added_at": datetime.utcnow()
    }
    
    users_collection.update_one(
        {"user_id": current_user["user_id"]},
        {"$push": {"inventory": item_data}}
    )
    
    return {"message": "Item added to inventory"}

# Get available item images
@app.get("/api/item-images")
async def get_item_images():
    """Return available item images for selection"""
    item_images = [
        {
            "id": "sword1",
            "name": "Efsanevi Kılıç",
            "image": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiBmaWxsPSIjMWYyOTM3Ii8+CjxwYXRoIGQ9Ik0zMiAxMEwzNiAxNEgzOFY1MEgzNFYxNEgzMkwzMiAxMFoiIGZpbGw9IiNmZmYiLz4KPHA+RWZzYW5ldmkgS8SxbMSxw6c8L3A+Cjwvc3ZnPgo="
        },
        {
            "id": "armor1", 
            "name": "Ejderha Zırhı",
            "image": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiBmaWxsPSIjOGI1Y2Y2Ii8+CjxwYXRoIGQ9Ik0zMiA4TDM4IDE2SDQ0VjQ4SDM4VjU2SDI2VjQ4SDIwVjE2SDI2TDMyIDhaIiBmaWxsPSIjZmZmIi8+Cjx0ZXh0IHg9IjMyIiB5PSI2MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2ZmZiIgZm9udC1zaXplPSI4Ij5aw4PCrXJoxLFkYTwvdGV4dD4KPC9zdmc+Cg=="
        },
        {
            "id": "potion1",
            "name": "Sağlık İksiri", 
            "image": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiBmaWxsPSIjMTBiOTgxIi8+CjxwYXRoIGQ9Ik0yNiAxNkgyMFY0OEgyNlY1Mkg0MFY0OEgzNFYxNkgyNloiIGZpbGw9IiNmZmYiLz4KPHA+U2HEn2zEsWsgxLBrc2lyaTwvcD4KPC9zdmc+Cg=="
        },
        {
            "id": "ring1",
            "name": "Güç Yüzüğü",
            "image": "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQiIGhlaWdodD0iNjQiIHZpZXdCb3g9IjAgMCA2NCA2NCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjY0IiBoZWlnaHQ9IjY0IiBmaWxsPSIjZjU5ZTBiIi8+CjxjaXJjbGUgY3g9IjMyIiBjeT0iMzIiIHI9IjE2IiBzdHJva2U9IiNmZmYiIHN0cm9rZS13aWR0aD0iNCIgZmlsbD0ibm9uZSIvPgo8Y2lyY2xlIGN4PSIzMiIgY3k9IjMyIiByPSI2IiBmaWxsPSIjZmZmIi8+Cjx0ZXh0IHg9IjMyIiB5PSI2MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0iI2ZmZiIgZm9udC1zaXplPSI4Ij5ZdXp1aw=="
        }
    ]
    return item_images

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

@app.put("/api/admin/topics/{topic_id}")
async def update_topic(topic_id: str, topic: Topic, current_user = Depends(verify_token)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Check if topic exists
    existing_topic = topics_collection.find_one({"topic_id": topic_id})
    if not existing_topic:
        raise HTTPException(status_code=404, detail="Topic not found")
    
    # Update topic data
    update_data = {
        "title": topic.title,
        "content": topic.content,
        "game_id": topic.game_id,
        "subtopic": topic.subtopic,
        "sub_subtopic": topic.sub_subtopic,
        "image": topic.image,
        "updated_at": datetime.utcnow()
    }
    
    result = topics_collection.update_one(
        {"topic_id": topic_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=400, detail="Topic update failed")
    
    return {"message": "Topic updated successfully"}

@app.get("/api/admin/users")
async def get_all_users(current_user = Depends(verify_token)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    users = list(users_collection.find({}, {"_id": 0, "password": 0}))
    return users

# Kategori yönetimi API'leri
@app.get("/api/admin/games")
async def get_games_admin(current_user = Depends(verify_token)):
    """Admin için oyunları ve kategorilerini getir"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    games = list(games_collection.find({}, {"_id": 0}))
    return games

@app.post("/api/admin/games/{game_id}/subtopics")
async def add_subtopic(game_id: str, subtopic_data: dict, current_user = Depends(verify_token)):
    """Oyuna yeni ana kategori ekle"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    subtopic_name = subtopic_data.get("name", "").strip()
    if not subtopic_name:
        raise HTTPException(status_code=400, detail="Kategori adı gerekli")
    
    # Oyunu bul
    game = games_collection.find_one({"game_id": game_id})
    if not game:
        raise HTTPException(status_code=404, detail="Oyun bulunamadı")
    
    # Kategori zaten var mı kontrol et
    if subtopic_name in game.get("subtopics", []):
        raise HTTPException(status_code=400, detail="Bu kategori zaten mevcut")
    
    # Kategoriyi ekle
    games_collection.update_one(
        {"game_id": game_id},
        {
            "$push": {"subtopics": subtopic_name},
            "$set": {f"sub_subtopics.{subtopic_name}": []}
        }
    )
    
    return {"message": f"'{subtopic_name}' kategorisi başarıyla eklendi"}

@app.delete("/api/admin/games/{game_id}/subtopics/{subtopic}")
async def delete_subtopic(game_id: str, subtopic: str, current_user = Depends(verify_token)):
    """Ana kategoriyi sil"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Oyunu bul
    game = games_collection.find_one({"game_id": game_id})
    if not game:
        raise HTTPException(status_code=404, detail="Oyun bulunamadı")
    
    if subtopic not in game.get("subtopics", []):
        raise HTTPException(status_code=404, detail="Kategori bulunamadı")
    
    # Bu kategoriye ait konuları kontrol et
    existing_topics = topics_collection.count_documents({"game_id": game_id, "subtopic": subtopic})
    if existing_topics > 0:
        raise HTTPException(status_code=400, detail=f"Bu kategoride {existing_topics} konu var. Önce konuları silin veya taşıyın.")
    
    # Kategoriyi sil
    games_collection.update_one(
        {"game_id": game_id},
        {
            "$pull": {"subtopics": subtopic},
            "$unset": {f"sub_subtopics.{subtopic}": ""}
        }
    )
    
    return {"message": f"'{subtopic}' kategorisi başarıyla silindi"}

@app.put("/api/admin/games/{game_id}/subtopics/{old_subtopic}")
async def update_subtopic(game_id: str, old_subtopic: str, subtopic_data: dict, current_user = Depends(verify_token)):
    """Ana kategori adını güncelle"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    new_name = subtopic_data.get("name", "").strip()
    if not new_name:
        raise HTTPException(status_code=400, detail="Yeni kategori adı gerekli")
    
    # Oyunu bul
    game = games_collection.find_one({"game_id": game_id})
    if not game:
        raise HTTPException(status_code=404, detail="Oyun bulunamadı")
    
    if old_subtopic not in game.get("subtopics", []):
        raise HTTPException(status_code=404, detail="Eski kategori bulunamadı")
    
    if new_name in game.get("subtopics", []) and new_name != old_subtopic:
        raise HTTPException(status_code=400, detail="Bu kategori adı zaten mevcut")
    
    # Kategoriyi güncelle
    subtopics = game["subtopics"]
    subtopic_index = subtopics.index(old_subtopic)
    subtopics[subtopic_index] = new_name
    
    # Alt kategorileri taşı
    sub_subtopics = game.get("sub_subtopics", {})
    if old_subtopic in sub_subtopics:
        sub_subtopics[new_name] = sub_subtopics.pop(old_subtopic)
    
    games_collection.update_one(
        {"game_id": game_id},
        {
            "$set": {
                "subtopics": subtopics,
                "sub_subtopics": sub_subtopics
            }
        }
    )
    
    # İlgili konuları güncelle
    topics_collection.update_many(
        {"game_id": game_id, "subtopic": old_subtopic},
        {"$set": {"subtopic": new_name}}
    )
    
    return {"message": f"'{old_subtopic}' kategorisi '{new_name}' olarak güncellendi"}

@app.post("/api/admin/games/{game_id}/subtopics/{subtopic}/sub-subtopics")
async def add_sub_subtopic(game_id: str, subtopic: str, sub_subtopic_data: dict, current_user = Depends(verify_token)):
    """Alt kategori ekle"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    sub_subtopic_name = sub_subtopic_data.get("name", "").strip()
    if not sub_subtopic_name:
        raise HTTPException(status_code=400, detail="Alt kategori adı gerekli")
    
    # Oyunu bul
    game = games_collection.find_one({"game_id": game_id})
    if not game:
        raise HTTPException(status_code=404, detail="Oyun bulunamadı")
    
    if subtopic not in game.get("subtopics", []):
        raise HTTPException(status_code=404, detail="Ana kategori bulunamadı")
    
    # Alt kategori zaten var mı kontrol et
    existing_sub_subtopics = game.get("sub_subtopics", {}).get(subtopic, [])
    if sub_subtopic_name in existing_sub_subtopics:
        raise HTTPException(status_code=400, detail="Bu alt kategori zaten mevcut")
    
    # Alt kategoriyi ekle
    games_collection.update_one(
        {"game_id": game_id},
        {"$push": {f"sub_subtopics.{subtopic}": sub_subtopic_name}}
    )
    
    return {"message": f"'{sub_subtopic_name}' alt kategorisi başarıyla eklendi"}

@app.delete("/api/admin/games/{game_id}/subtopics/{subtopic}/sub-subtopics/{sub_subtopic}")
async def delete_sub_subtopic(game_id: str, subtopic: str, sub_subtopic: str, current_user = Depends(verify_token)):
    """Alt kategoriyi sil"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Bu alt kategoriye ait konuları kontrol et
    existing_topics = topics_collection.count_documents({
        "game_id": game_id, 
        "subtopic": subtopic, 
        "sub_subtopic": sub_subtopic
    })
    if existing_topics > 0:
        raise HTTPException(status_code=400, detail=f"Bu alt kategoride {existing_topics} konu var. Önce konuları silin veya taşıyın.")
    
    # Alt kategoriyi sil
    games_collection.update_one(
        {"game_id": game_id},
        {"$pull": {f"sub_subtopics.{subtopic}": sub_subtopic}}
    )
    
    return {"message": f"'{sub_subtopic}' alt kategorisi başarıyla silindi"}

@app.put("/api/admin/games/{game_id}/subtopics/{subtopic}/sub-subtopics/{old_sub_subtopic}")
async def update_sub_subtopic(game_id: str, subtopic: str, old_sub_subtopic: str, sub_subtopic_data: dict, current_user = Depends(verify_token)):
    """Alt kategori adını güncelle"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    new_name = sub_subtopic_data.get("name", "").strip()
    if not new_name:
        raise HTTPException(status_code=400, detail="Yeni alt kategori adı gerekli")
    
    # Oyunu bul
    game = games_collection.find_one({"game_id": game_id})
    if not game:
        raise HTTPException(status_code=404, detail="Oyun bulunamadı")
    
    existing_sub_subtopics = game.get("sub_subtopics", {}).get(subtopic, [])
    if old_sub_subtopic not in existing_sub_subtopics:
        raise HTTPException(status_code=404, detail="Eski alt kategori bulunamadı")
    
    if new_name in existing_sub_subtopics and new_name != old_sub_subtopic:
        raise HTTPException(status_code=400, detail="Bu alt kategori adı zaten mevcut")
    
    # Alt kategoriyi güncelle - İki ayrı işlem olarak yap
    # Önce eski adı çıkar
    games_collection.update_one(
        {"game_id": game_id},
        {"$pull": {f"sub_subtopics.{subtopic}": old_sub_subtopic}}
    )
    
    # Sonra yeni adı ekle
    games_collection.update_one(
        {"game_id": game_id},
        {"$push": {f"sub_subtopics.{subtopic}": new_name}}
    )
    
    # İlgili konuları güncelle
    topics_collection.update_many(
        {"game_id": game_id, "subtopic": subtopic, "sub_subtopic": old_sub_subtopic},
        {"$set": {"sub_subtopic": new_name}}
    )
    
    return {"message": f"'{old_sub_subtopic}' alt kategorisi '{new_name}' olarak güncellendi"}

# Oyun yönetimi API'leri
@app.post("/api/admin/games")
async def create_game(game_data: GameModel, current_user = Depends(verify_token)):
    """Yeni oyun ekle"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Oyun ID zaten var mı kontrol et
    existing_game = games_collection.find_one({"game_id": game_data.game_id})
    if existing_game:
        raise HTTPException(status_code=400, detail="Bu oyun ID'si zaten mevcut")
    
    # Alt konular tanımı
    sub_subtopics = {
        "Pazar Alanı": ["Silah Satışı", "Zırh Satışı", "Aksesuar Satışı", "Takas Köşesi", "Müzayede"],
        "Karakter": ["Stat Rehberi", "Class Karşılaştırma", "Build Önerileri", "Level Rehberi", "PvP Taktikleri"],
        "Serverlar": ["Server Karşılaştırma", "Etkinlikler", "Guild Reklamları", "Server Haberleri", "Transfer"],
        "Rehberler": ["Başlangıç Rehberi", "Profesyonel Rehberler", "Boss Rehberi", "Quest Rehberi", "Item Rehberi"],
        "Duyurular": ["Resmi Duyurular", "Güncelleme Notları", "Etkinlik Duyuruları", "Bakım Bildirimleri", "Topluluk"]
    }
    
    new_game = {
        "game_id": game_data.game_id,
        "name": game_data.name,
        "image": game_data.image or "",
        "description": game_data.description or "",
        "grid_order": game_data.grid_order or 0,
        "subtopics": ["Pazar Alanı", "Karakter", "Serverlar", "Rehberler", "Duyurular"],
        "sub_subtopics": sub_subtopics
    }
    
    games_collection.insert_one(new_game)
    return {"message": f"'{game_data.name}' oyunu başarıyla eklendi"}

@app.put("/api/admin/games/{game_id}")
async def update_game(game_id: str, game_data: dict, current_user = Depends(verify_token)):
    """Oyun bilgilerini güncelle"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Oyunu bul
    game = games_collection.find_one({"game_id": game_id})
    if not game:
        raise HTTPException(status_code=404, detail="Oyun bulunamadı")
    
    update_data = {}
    if "name" in game_data and game_data["name"].strip():
        update_data["name"] = game_data["name"].strip()
    if "image" in game_data:
        update_data["image"] = game_data["image"]
    if "description" in game_data:
        update_data["description"] = game_data["description"]
    if "grid_order" in game_data:
        update_data["grid_order"] = int(game_data["grid_order"])
    
    if update_data:
        games_collection.update_one({"game_id": game_id}, {"$set": update_data})
        return {"message": f"'{game_id}' oyunu başarıyla güncellendi"}
    
    return {"message": "Güncelleme yapılacak alan bulunamadı"}

@app.delete("/api/admin/games/{game_id}")
async def delete_game(game_id: str, current_user = Depends(verify_token)):
    """Oyunu sil"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Oyunu bul
    game = games_collection.find_one({"game_id": game_id})
    if not game:
        raise HTTPException(status_code=404, detail="Oyun bulunamadı")
    
    # Bu oyuna ait konuları kontrol et
    existing_topics = topics_collection.count_documents({"game_id": game_id})
    if existing_topics > 0:
        raise HTTPException(status_code=400, detail=f"Bu oyunda {existing_topics} konu var. Önce konuları silin veya taşıyın.")
    
    # Oyunu sil
    games_collection.delete_one({"game_id": game_id})
    return {"message": f"'{game['name']}' oyunu başarıyla silindi"}

@app.get("/api/admin/games/grid-settings")
async def get_grid_settings(current_user = Depends(verify_token)):
    """Grid ayarlarını getir"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    # Mevcut oyunların grid order bilgilerini getir
    games = list(games_collection.find({}, {"_id": 0}).sort("grid_order", 1))
    return {
        "games": games,
        "total_games": len(games)
    }

@app.put("/api/admin/games/grid-settings")
async def update_grid_settings(grid_data: dict, current_user = Depends(verify_token)):
    """Grid ayarlarını güncelle"""
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    game_orders = grid_data.get("game_orders", [])
    
    for order_data in game_orders:
        games_collection.update_one(
            {"game_id": order_data["game_id"]},
            {"$set": {"grid_order": order_data["order"]}}
        )
    
    return {"message": "Grid sıralaması başarıyla güncellendi"}

# ============= MESSAGING SYSTEM API ENDPOINTS =============

# WebSocket endpoint for real-time messaging
@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str, token: str = None):
    if not token:
        await websocket.close(code=4001, reason="Token required")
        return
        
    user = await verify_websocket_token(token)
    if not user or user["user_id"] != user_id:
        await websocket.close(code=4001, reason="Invalid token")
        return
        
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)
            
            if message_data.get("type") == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))
            
    except WebSocketDisconnect:
        await manager.disconnect_user(user_id)

# Send a message
@app.post("/api/messages/send")
async def send_message(message_data: MessageCreate, current_user = Depends(verify_token)):
    # Verify recipient exists
    recipient = users_collection.find_one({"user_id": message_data.recipient_id})
    if not recipient:
        raise HTTPException(status_code=404, detail="Recipient not found")
    
    # Create message
    message_id = str(uuid.uuid4())
    new_message = {
        "message_id": message_id,
        "sender_id": current_user["user_id"],
        "recipient_id": message_data.recipient_id,
        "content": message_data.content,
        "image": message_data.image,
        "timestamp": datetime.utcnow(),
        "read": False
    }
    
    # Save to database
    messages_collection.insert_one(new_message)
    
    # Send real-time notification to recipient
    notification_message = {
        "type": "new_message",
        "message": {
            "message_id": message_id,
            "sender_id": current_user["user_id"],
            "sender_username": current_user["username"],
            "content": message_data.content,
            "image": message_data.image,
            "timestamp": new_message["timestamp"].isoformat()
        }
    }
    
    await manager.send_personal_message(notification_message, message_data.recipient_id)
    
    # Create notification record
    notification = {
        "notification_id": str(uuid.uuid4()),
        "user_id": message_data.recipient_id,
        "type": "message",
        "title": f"{current_user['username']} mesaj gönderdi",
        "message": message_data.content[:50] + "..." if len(message_data.content) > 50 else message_data.content,
        "read": False,
        "created_at": datetime.utcnow(),
        "related_id": message_id
    }
    notifications_collection.insert_one(notification)
    
    return {"message": "Message sent successfully", "message_id": message_id}

# Get conversation between two users
@app.get("/api/messages/conversation/{user_id}")
async def get_conversation(user_id: str, current_user = Depends(verify_token)):
    # Verify the other user exists
    other_user = users_collection.find_one({"user_id": user_id})
    if not other_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get messages between users
    messages = list(messages_collection.find({
        "$or": [
            {"sender_id": current_user["user_id"], "recipient_id": user_id},
            {"sender_id": user_id, "recipient_id": current_user["user_id"]}
        ]
    }, {"_id": 0}).sort("timestamp", 1))
    
    # Mark messages as read
    messages_collection.update_many(
        {"sender_id": user_id, "recipient_id": current_user["user_id"], "read": False},
        {"$set": {"read": True}}
    )
    
    # Format messages for response
    formatted_messages = []
    for msg in messages:
        formatted_messages.append({
            "message_id": msg["message_id"],
            "sender_id": msg["sender_id"],
            "recipient_id": msg["recipient_id"],
            "content": msg["content"],
            "image": msg.get("image"),
            "timestamp": msg["timestamp"].isoformat(),
            "read": msg["read"]
        })
    
    return {
        "user": {
            "user_id": other_user["user_id"],
            "username": other_user["username"]
        },
        "messages": formatted_messages
    }

# Get all conversations for current user
@app.get("/api/messages/conversations")
async def get_conversations(current_user = Depends(verify_token)):
    user_id = current_user["user_id"]
    
    # Get all unique conversation partners
    pipeline = [
        {
            "$match": {
                "$or": [
                    {"sender_id": user_id},
                    {"recipient_id": user_id}
                ]
            }
        },
        {
            "$sort": {"timestamp": -1}
        },
        {
            "$group": {
                "_id": {
                    "$cond": [
                        {"$eq": ["$sender_id", user_id]},
                        "$recipient_id",
                        "$sender_id"
                    ]
                },
                "last_message": {"$first": "$content"},
                "last_message_time": {"$first": "$timestamp"},
                "last_sender": {"$first": "$sender_id"}
            }
        }
    ]
    
    conversations = list(messages_collection.aggregate(pipeline))
    
    # Get user details and unread counts
    formatted_conversations = []
    for conv in conversations:
        other_user_id = conv["_id"]
        other_user = users_collection.find_one({"user_id": other_user_id})
        
        if other_user:
            # Count unread messages from this user
            unread_count = messages_collection.count_documents({
                "sender_id": other_user_id,
                "recipient_id": user_id,
                "read": False
            })
            
            formatted_conversations.append({
                "user_id": other_user["user_id"],
                "username": other_user["username"],
                "last_message": conv["last_message"],
                "last_message_time": conv["last_message_time"].isoformat(),
                "unread_count": unread_count,
                "online": other_user_id in manager.online_users
            })
    
    # Sort by last message time
    formatted_conversations.sort(key=lambda x: x["last_message_time"], reverse=True)
    
    return formatted_conversations

# Get all users for messaging (exclude current user)
@app.get("/api/messages/users")
async def get_users_for_messaging(current_user = Depends(verify_token)):
    users = list(users_collection.find(
        {"user_id": {"$ne": current_user["user_id"]}},
        {"_id": 0, "user_id": 1, "username": 1}
    ))
    
    # Add online status
    for user in users:
        user["online"] = user["user_id"] in manager.online_users
    
    return users

# Get notifications for current user
@app.get("/api/notifications")
async def get_notifications(current_user = Depends(verify_token)):
    notifications = list(notifications_collection.find(
        {"user_id": current_user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).limit(50))
    
    # Format timestamps
    for notif in notifications:
        notif["created_at"] = notif["created_at"].isoformat()
    
    return notifications

# Mark notification as read
@app.put("/api/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user = Depends(verify_token)):
    result = notifications_collection.update_one(
        {"notification_id": notification_id, "user_id": current_user["user_id"]},
        {"$set": {"read": True}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    return {"message": "Notification marked as read"}

# Mark all notifications as read
@app.put("/api/notifications/read-all")
async def mark_all_notifications_read(current_user = Depends(verify_token)):
    notifications_collection.update_many(
        {"user_id": current_user["user_id"], "read": False},
        {"$set": {"read": True}}
    )
    
    return {"message": "All notifications marked as read"}

# Get online users
@app.get("/api/messages/online-users")
async def get_online_users(current_user = Depends(verify_token)):
    online_user_ids = list(manager.online_users)
    
    if not online_user_ids:
        return []
    
    online_users = list(users_collection.find(
        {"user_id": {"$in": online_user_ids}},
        {"_id": 0, "user_id": 1, "username": 1}
    ))
    
    return online_users



# ============= SEARCH & FILTER SYSTEM API ENDPOINTS =============

# Arama modeli
class SearchRequest(BaseModel):
    query: str
    game_id: Optional[str] = None
    subtopic: Optional[str] = None
    sub_subtopic: Optional[str] = None
    author: Optional[str] = None
    date_from: Optional[str] = None
    date_to: Optional[str] = None
    content_type: Optional[str] = "all"  # all, topics, users
    sort_by: Optional[str] = "relevance"  # relevance, date, popularity
    page: Optional[int] = 1
    limit: Optional[int] = 20

# Global arama endpoint'i
@app.post("/api/search")
async def global_search(search_request: SearchRequest):
    """Kapsamlı arama sistemi - konular, kullanıcılar ve içerikler"""
    try:
        query = search_request.query.strip()
        if not query or len(query) < 2:
            raise HTTPException(status_code=400, detail="Arama terimi en az 2 karakter olmalıdır")
        
        results = {
            "topics": [],
            "users": [],
            "total_count": 0,
            "search_time": datetime.utcnow().isoformat(),
            "query": query,
            "filters": {
                "game_id": search_request.game_id,
                "subtopic": search_request.subtopic,
                "sub_subtopic": search_request.sub_subtopic,
                "author": search_request.author,
                "date_from": search_request.date_from,
                "date_to": search_request.date_to
            }
        }
        
        # Konu araması
        if search_request.content_type in ["all", "topics"]:
            topic_query = {
                "$or": [
                    {"title": {"$regex": query, "$options": "i"}},
                    {"content": {"$regex": query, "$options": "i"}},
                    {"author": {"$regex": query, "$options": "i"}}
                ]
            }
            
            # Filtreleri uygula
            if search_request.game_id:
                topic_query["game_id"] = search_request.game_id
            if search_request.subtopic:
                topic_query["subtopic"] = search_request.subtopic
            if search_request.sub_subtopic:
                topic_query["sub_subtopic"] = search_request.sub_subtopic
            if search_request.author:
                topic_query["author"] = {"$regex": search_request.author, "$options": "i"}
            
            # Tarih filtresi
            if search_request.date_from or search_request.date_to:
                date_filter = {}
                if search_request.date_from:
                    date_filter["$gte"] = datetime.fromisoformat(search_request.date_from.replace('Z', '+00:00'))
                if search_request.date_to:
                    date_filter["$lte"] = datetime.fromisoformat(search_request.date_to.replace('Z', '+00:00'))
                topic_query["created_at"] = date_filter
            
            # Sıralama
            sort_options = {
                "relevance": [("title", 1), ("created_at", -1)],  # Başlık eşleşmesi önce
                "date": [("created_at", -1)],
                "popularity": [("replies", -1), ("created_at", -1)]  # Yanıt sayısına göre
            }
            sort_field = sort_options.get(search_request.sort_by, sort_options["relevance"])
            
            # Sayfalama
            skip = (search_request.page - 1) * search_request.limit
            
            topics = list(topics_collection.find(topic_query, {"_id": 0})
                         .sort(sort_field)
                         .skip(skip)
                         .limit(search_request.limit))
            
            # Oyun bilgilerini ekle
            for topic in topics:
                game = games_collection.find_one({"game_id": topic["game_id"]}, {"_id": 0, "name": 1})
                topic["game_name"] = game["name"] if game else "Bilinmeyen Oyun"
                topic["reply_count"] = len(topic.get("replies", []))
                
                # Arama terimini vurgula
                topic["title_highlighted"] = highlight_search_term(topic["title"], query)
                topic["content_snippet"] = create_content_snippet(topic["content"], query)
            
            results["topics"] = topics
        
        # Kullanıcı araması
        if search_request.content_type in ["all", "users"]:
            user_query = {
                "$or": [
                    {"username": {"$regex": query, "$options": "i"}},
                    {"email": {"$regex": query, "$options": "i"}}
                ]
            }
            
            users = list(users_collection.find(user_query, 
                        {"_id": 0, "password": 0, "email": 0})
                        .limit(search_request.limit))
            
            # Kullanıcı istatistikleri ekle
            for user in users:
                user_topics = topics_collection.count_documents({"author": user["username"]})
                user_replies = topics_collection.count_documents({"replies.author": user["username"]})
                user["topic_count"] = user_topics
                user["reply_count"] = user_replies
                user["username_highlighted"] = highlight_search_term(user["username"], query)
            
            results["users"] = users
        
        # Toplam sonuç sayısı
        results["total_count"] = len(results["topics"]) + len(results["users"])
        
        return results
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Arama sırasında hata: {str(e)}")

# Arama önerileri endpoint'i (Auto-complete)
@app.get("/api/search/suggestions")
async def get_search_suggestions(q: str = "", limit: int = 10):
    """Arama önerileri - otomatik tamamlama"""
    try:
        if not q or len(q) < 2:
            return {"suggestions": []}
        
        suggestions = []
        
        # Konu başlıklarından öneriler
        topic_suggestions = list(topics_collection.find(
            {"title": {"$regex": q, "$options": "i"}},
            {"_id": 0, "title": 1, "game_id": 1}
        ).limit(limit // 2))
        
        for topic in topic_suggestions:
            game = games_collection.find_one({"game_id": topic["game_id"]}, {"_id": 0, "name": 1})
            suggestions.append({
                "text": topic["title"],
                "type": "topic",
                "game": game["name"] if game else "",
                "icon": "📝"
            })
        
        # Kullanıcı adlarından öneriler
        user_suggestions = list(users_collection.find(
            {"username": {"$regex": q, "$options": "i"}},
            {"_id": 0, "username": 1}
        ).limit(limit // 2))
        
        for user in user_suggestions:
            suggestions.append({
                "text": user["username"],
                "type": "user",
                "game": "",
                "icon": "👤"
            })
        
        # Oyun adlarından öneriler
        game_suggestions = list(games_collection.find(
            {"name": {"$regex": q, "$options": "i"}},
            {"_id": 0, "name": 1}
        ).limit(limit // 4))
        
        for game in game_suggestions:
            suggestions.append({
                "text": game["name"],
                "type": "game",
                "game": game["name"],
                "icon": "🎮"
            })
        
        return {"suggestions": suggestions[:limit]}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Öneriler alınırken hata: {str(e)}")

# Popüler arama terimleri
@app.get("/api/search/popular")
async def get_popular_searches():
    """Popüler arama terimleri"""
    try:
        # Popüler konular (en çok yanıtlanan)
        popular_topics = list(topics_collection.aggregate([
            {"$addFields": {"reply_count": {"$size": "$replies"}}},
            {"$match": {"reply_count": {"$gt": 0}}},
            {"$sort": {"reply_count": -1}},
            {"$limit": 5},
            {"$project": {"title": 1, "reply_count": 1, "game_id": 1, "_id": 0}}
        ]))
        
        # Oyun bazlı popüler aramalar
        game_searches = []
        games = list(games_collection.find({}, {"_id": 0, "name": 1, "game_id": 1}).limit(5))
        for game in games:
            topic_count = topics_collection.count_documents({"game_id": game["game_id"]})
            game_searches.append({
                "term": game["name"],
                "count": topic_count,
                "type": "game"
            })
        
        # Kategori bazlı popüler aramalar
        category_searches = [
            {"term": "Pazar Alanı", "type": "category", "count": topics_collection.count_documents({"subtopic": "Pazar Alanı"})},
            {"term": "Karakter", "type": "category", "count": topics_collection.count_documents({"subtopic": "Karakter"})},
            {"term": "Rehberler", "type": "category", "count": topics_collection.count_documents({"subtopic": "Rehberler"})},
        ]
        
        return {
            "popular_topics": popular_topics,
            "popular_games": game_searches,
            "popular_categories": sorted(category_searches, key=lambda x: x["count"], reverse=True)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Popüler aramalar alınırken hata: {str(e)}")

# Gelişmiş filtre seçenekleri
@app.get("/api/search/filters")
async def get_filter_options():
    """Arama filtreleri için kullanılabilir seçenekler"""
    try:
        # Oyunlar
        games = list(games_collection.find({}, {"_id": 0, "game_id": 1, "name": 1}))
        
        # Kategoriler (subtopics)
        subtopics = topics_collection.distinct("subtopic")
        
        # Yazarlar (en aktif 20)
        authors = list(topics_collection.aggregate([
            {"$group": {"_id": "$author", "count": {"$sum": 1}}},
            {"$sort": {"count": -1}},
            {"$limit": 20},
            {"$project": {"username": "$_id", "topic_count": "$count", "_id": 0}}
        ]))
        
        # Tarih aralıkları
        date_ranges = [
            {"label": "Son 24 saat", "value": "1d"},
            {"label": "Son hafta", "value": "7d"},
            {"label": "Son ay", "value": "30d"},
            {"label": "Son 3 ay", "value": "90d"},
            {"label": "Son yıl", "value": "365d"}
        ]
        
        return {
            "games": games,
            "subtopics": subtopics,
            "authors": authors,
            "date_ranges": date_ranges,
            "sort_options": [
                {"label": "Alakalılık", "value": "relevance"},
                {"label": "En yeni", "value": "date"},
                {"label": "Popülerlik", "value": "popularity"}
            ]
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Filtre seçenekleri alınırken hata: {str(e)}")

# Arama geçmişi (kullanıcı bazlı) - opsiyonel
@app.get("/api/search/history")
async def get_search_history(current_user = Depends(verify_token)):
    """Kullanıcının arama geçmişi"""
    try:
        # Şimdilik basit bir implementasyon - gelecekte arama geçmişi tablosu eklenebilir
        return {"history": []}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Arama geçmişi alınırken hata: {str(e)}")

# Yardımcı fonksiyonlar
def highlight_search_term(text: str, term: str) -> str:
    """Arama terimini metinde vurgula"""
    if not text or not term:
        return text
    
    import re
    pattern = re.compile(re.escape(term), re.IGNORECASE)
    return pattern.sub(f'<mark>{term}</mark>', text)

def create_content_snippet(content: str, term: str, max_length: int = 150) -> str:
    """İçerikten arama terimine göre snippet oluştur"""
    if not content:
        return ""
    
    import re
    
    # Arama teriminin bulunduğu pozisyonu bul
    pattern = re.compile(re.escape(term), re.IGNORECASE)
    match = pattern.search(content)
    
    if match:
        start = max(0, match.start() - 50)
        end = min(len(content), match.end() + 100)
        snippet = content[start:end]
        
        # Başlangıç ve bitiş işaretleri
        if start > 0:
            snippet = "..." + snippet
        if end < len(content):
            snippet = snippet + "..."
            
        # Arama terimini vurgula
        snippet = pattern.sub(f'<mark>{term}</mark>', snippet)
        return snippet
    
    # Arama terimi bulunamazsa baştan snippet al
    snippet = content[:max_length]
    if len(content) > max_length:
        snippet += "..."
    
    return snippet

# Site Settings APIs - Admin paneli için site ayarları
@app.get("/api/site-settings")
async def get_site_settings():
    """Site ayarlarını getir"""
    try:
        # Varsayılan ayarları kontrol et
        settings = settings_collection.find_one()
        if not settings:
            # Varsayılan ayarları oluştur
            default_settings = {
                "homepage_title": "Oyun Forumu'na Hoş Geldiniz",
                "homepage_description": "Favori oyunlarınız hakkında tartışın, arkadaşlar edinin ve deneyimlerinizi paylaşın!",
                "title_size": "text-5xl",
                "title_color": "from-blue-400 to-purple-500",
                "title_position": "text-center",
                "description_size": "text-xl",
                "description_color": "text-gray-300",
                "description_position": "text-center",
                "updated_at": datetime.utcnow()
            }
            settings_collection.insert_one(default_settings)
            settings = default_settings
        
        return {
            "homepage_title": settings.get("homepage_title", "Oyun Forumu'na Hoş Geldiniz"),
            "homepage_description": settings.get("homepage_description", "Favori oyunlarınız hakkında tartışın, arkadaşlar edinin ve deneyimlerinizi paylaşın!"),
            "title_size": settings.get("title_size", "text-5xl"),
            "title_color": settings.get("title_color", "from-blue-400 to-purple-500"),
            "title_position": settings.get("title_position", "text-center"),
            "description_size": settings.get("description_size", "text-xl"),
            "description_color": settings.get("description_color", "text-gray-300"),
            "description_position": settings.get("description_position", "text-center")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Site ayarları alınamadı: {str(e)}")

@app.put("/api/admin/site-settings")
async def update_site_settings(
    settings_data: dict,
    current_user: dict = Depends(verify_token)
):
    """Site ayarlarını güncelle - Sadece admin"""
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Bu işlem için admin yetkisi gereklidir")
    
    try:
        # Ayarları güncelle veya oluştur
        update_data = {
            "homepage_title": settings_data.get("homepage_title", "Oyun Forumu'na Hoş Geldiniz"),
            "homepage_description": settings_data.get("homepage_description", "Favori oyunlarınız hakkında tartışın, arkadaşlar edinin ve deneyimlerinizi paylaşın!"),
            "title_size": settings_data.get("title_size", "text-5xl"),
            "title_color": settings_data.get("title_color", "from-blue-400 to-purple-500"),
            "title_position": settings_data.get("title_position", "text-center"),
            "description_size": settings_data.get("description_size", "text-xl"),
            "description_color": settings_data.get("description_color", "text-gray-300"),
            "description_position": settings_data.get("description_position", "text-center"),
            "updated_at": datetime.utcnow()
        }
        
        result = settings_collection.update_one(
            {},  # Tüm dökümanları etkiler (tek ayar dökümanı olduğu için)
            {"$set": update_data},
            upsert=True  # Yoksa oluştur
        )
        
        return {
            "message": "Site ayarları başarıyla güncellendi",
            "settings": {
                "homepage_title": update_data["homepage_title"],
                "homepage_description": update_data["homepage_description"],
                "title_size": update_data["title_size"],
                "title_color": update_data["title_color"],
                "title_position": update_data["title_position"],
                "description_size": update_data["description_size"],
                "description_color": update_data["description_color"],
                "description_position": update_data["description_position"]
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Site ayarları güncellenemedi: {str(e)}")

# Popüler Kategoriler API - Anasayfa için
@app.get("/api/popular-categories")
async def get_popular_categories():
    """Admin tarafından seçili popüler kategorileri getir, yoksa otomatik hesapla"""
    try:
        # Önce admin tarafından seçili kategorileri kontrol et
        admin_categories = list(popular_categories_config_collection.find({}, {"_id": 0}).sort("display_order", 1))
        
        if admin_categories:
            # Admin seçili kategoriler varsa, bunları kullan
            result_categories = []
            for admin_cat in admin_categories:
                # Güncel konu sayısını hesapla
                topic_count = topics_collection.count_documents({
                    "game_id": admin_cat["game_id"],
                    "subtopic": admin_cat["category"],
                    **({"sub_subtopic": admin_cat["sub_category"]} if admin_cat.get("sub_category") else {})
                })
                
                # Oyun bilgilerini getir
                game = games_collection.find_one({"game_id": admin_cat["game_id"]}, {"_id": 0})
                if game:
                    category_data = {
                        "game_id": admin_cat["game_id"],
                        "game_name": game["name"],
                        "game_image": game.get("image"),
                        "category": admin_cat["category"],
                        "category_type": admin_cat["category_type"],
                        "topic_count": topic_count,
                        "display_name": admin_cat["display_name"]
                    }
                    
                    if admin_cat.get("sub_category"):
                        category_data["sub_category"] = admin_cat["sub_category"]
                    
                    result_categories.append(category_data)
            
            return {
                "popular_categories": result_categories,
                "total_categories": len(result_categories),
                "last_updated": datetime.utcnow().isoformat(),
                "admin_managed": True
            }
        
        # Admin seçili kategori yoksa otomatik hesapla (fallback)
        games = list(games_collection.find({}, {"_id": 0}))
        category_stats = []
        
        for game in games:
            game_id = game.get("game_id")
            game_name = game.get("name")
            game_image = game.get("image")
            
            # Her subtopic için istatistikleri hesapla
            subtopics = game.get("subtopics", [])
            for subtopic in subtopics:
                # Bu kategori için konu sayısını hesapla
                topic_count = topics_collection.count_documents({
                    "game_id": game_id,
                    "subtopic": subtopic
                })
                
                if topic_count > 0:  # Sadece konu sayısı 0'dan büyük olanları ekle
                    category_stats.append({
                        "game_id": game_id,
                        "game_name": game_name,
                        "game_image": game_image,
                        "category": subtopic,
                        "category_type": "subtopic",
                        "topic_count": topic_count,
                        "display_name": f"{game_name} - {subtopic}"
                    })
                
                # Sub-subtopic'ler için de hesapla
                sub_subtopics = game.get("sub_subtopics", {}).get(subtopic, [])
                for sub_subtopic in sub_subtopics:
                    sub_topic_count = topics_collection.count_documents({
                        "game_id": game_id,
                        "subtopic": subtopic,
                        "sub_subtopic": sub_subtopic
                    })
                    
                    if sub_topic_count > 0:
                        category_stats.append({
                            "game_id": game_id,
                            "game_name": game_name,
                            "game_image": game_image,
                            "category": subtopic,
                            "sub_category": sub_subtopic,
                            "category_type": "sub_subtopic",
                            "topic_count": sub_topic_count,
                            "display_name": f"{game_name} - {subtopic} - {sub_subtopic}"
                        })
        
        # Konu sayısına göre sırala ve en popüler 10'unu al
        popular_categories = sorted(category_stats, key=lambda x: x["topic_count"], reverse=True)[:10]
        
        return {
            "popular_categories": popular_categories,
            "total_categories": len(category_stats),
            "last_updated": datetime.utcnow().isoformat(),
            "admin_managed": False
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Popüler kategoriler alınırken hata: {str(e)}")

# Admin Popüler Kategoriler Yönetimi API'leri
@app.get("/api/admin/popular-categories")
async def get_admin_popular_categories(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Admin tarafından seçili popüler kategorileri getir"""
    try:
        # Token doğrulama
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        
        # Kullanıcı bilgilerini getir
        user = users_collection.find_one({"user_id": user_id}, {"_id": 0})
        if not user or user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Bu işlem için admin yetkisi gereklidir")
        
        # Admin seçili kategorileri getir
        admin_categories = list(popular_categories_config_collection.find({}, {"_id": 0}).sort("display_order", 1))
        
        # Kategori detaylarını zenginleştir
        result_categories = []
        for admin_cat in admin_categories:
            # Güncel konu sayısını hesapla
            topic_count = topics_collection.count_documents({
                "game_id": admin_cat["game_id"],
                "subtopic": admin_cat["category"],
                **({"sub_subtopic": admin_cat["sub_category"]} if admin_cat.get("sub_category") else {})
            })
            
            # Oyun bilgilerini getir
            game = games_collection.find_one({"game_id": admin_cat["game_id"]}, {"_id": 0})
            if game:
                category_data = {
                    "id": admin_cat["id"],
                    "game_id": admin_cat["game_id"],
                    "game_name": game["name"],
                    "game_image": game.get("image"),
                    "category": admin_cat["category"],
                    "category_type": admin_cat["category_type"],
                    "topic_count": topic_count,
                    "display_name": admin_cat["display_name"],
                    "display_order": admin_cat["display_order"],
                    "created_at": admin_cat["created_at"]
                }
                
                if admin_cat.get("sub_category"):
                    category_data["sub_category"] = admin_cat["sub_category"]
                
                result_categories.append(category_data)
        
        return {
            "popular_categories": result_categories,
            "total_count": len(result_categories),
            "last_updated": datetime.utcnow().isoformat()
        }
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token süresi dolmuş")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Geçersiz token")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Admin popüler kategoriler alınırken hata: {str(e)}")

@app.post("/api/admin/popular-categories")
async def add_popular_category(
    category_data: PopularCategoryAdd,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Admin popüler kategori listesine yeni kategori ekler"""
    try:
        # Token doğrulama
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        
        # Kullanıcı bilgilerini getir
        user = users_collection.find_one({"user_id": user_id}, {"_id": 0})
        if not user or user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Bu işlem için admin yetkisi gereklidir")
        
        # Oyun var mı kontrol et
        game = games_collection.find_one({"game_id": category_data.game_id}, {"_id": 0})
        if not game:
            raise HTTPException(status_code=404, detail="Oyun bulunamadı")
        
        # Kategori var mı kontrol et
        if category_data.category_type == "subtopic":
            if category_data.category not in game.get("subtopics", []):
                raise HTTPException(status_code=400, detail="Bu kategori oyunda bulunmuyor")
        elif category_data.category_type == "sub_subtopic":
            if not category_data.sub_category:
                raise HTTPException(status_code=400, detail="Alt kategori tipinde sub_category gereklidir")
            sub_subtopics = game.get("sub_subtopics", {}).get(category_data.category, [])
            if category_data.sub_category not in sub_subtopics:
                raise HTTPException(status_code=400, detail="Bu alt kategori oyunda bulunmuyor")
        
        # Aynı kategori zaten ekli mi kontrol et
        existing_category = popular_categories_config_collection.find_one({
            "game_id": category_data.game_id,
            "category": category_data.category,
            "sub_category": category_data.sub_category
        })
        
        if existing_category:
            raise HTTPException(status_code=400, detail="Bu kategori zaten popüler kategoriler listesinde")
        
        # Yeni display_order belirle
        max_order = popular_categories_config_collection.find_one(
            {}, 
            {"display_order": 1}, 
            sort=[("display_order", -1)]
        )
        next_order = (max_order.get("display_order", 0) + 1) if max_order else 1
        
        # Display name oluştur
        display_name = f"{game['name']} - {category_data.category}"
        if category_data.sub_category:
            display_name += f" - {category_data.sub_category}"
        
        # Yeni kategori ekle
        new_category = {
            "id": str(uuid.uuid4()),
            "game_id": category_data.game_id,
            "category": category_data.category,
            "sub_category": category_data.sub_category,
            "category_type": category_data.category_type,
            "display_name": display_name,
            "display_order": next_order,
            "created_at": datetime.utcnow().isoformat()
        }
        
        popular_categories_config_collection.insert_one(new_category)
        
        # Remove MongoDB _id field for JSON serialization
        new_category.pop('_id', None)
        
        return {
            "message": "Popüler kategori başarıyla eklendi",
            "category": new_category
        }
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token süresi dolmuş")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Geçersiz token")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Popüler kategori eklenirken hata: {str(e)}")

@app.delete("/api/admin/popular-categories/{category_id}")
async def delete_popular_category(
    category_id: str,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Admin popüler kategori listesinden kategori siler"""
    try:
        # Token doğrulama
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        
        # Kullanıcı bilgilerini getir
        user = users_collection.find_one({"user_id": user_id}, {"_id": 0})
        if not user or user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Bu işlem için admin yetkisi gereklidir")
        
        # Kategori var mı kontrol et
        category = popular_categories_config_collection.find_one({"id": category_id})
        if not category:
            raise HTTPException(status_code=404, detail="Popüler kategori bulunamadı")
        
        # Kategoriyi sil
        popular_categories_config_collection.delete_one({"id": category_id})
        
        return {
            "message": "Popüler kategori başarıyla silindi"
        }
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token süresi dolmuş")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Geçersiz token")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Popüler kategori silinirken hata: {str(e)}")

@app.put("/api/admin/popular-categories/order")
async def update_popular_categories_order(
    order_data: PopularCategoryOrderUpdate,
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    """Admin popüler kategoriler sıralamasını günceller"""
    try:
        # Token doğrulama
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        
        # Kullanıcı bilgilerini getir
        user = users_collection.find_one({"user_id": user_id}, {"_id": 0})
        if not user or user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Bu işlem için admin yetkisi gereklidir")
        
        # Kategori sıralamasını güncelle
        for category_order in order_data.category_orders:
            popular_categories_config_collection.update_one(
                {"id": category_order["id"]},
                {"$set": {"display_order": category_order["order"]}}
            )
        
        return {
            "message": "Popüler kategoriler sıralaması başarıyla güncellendi"
        }
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token süresi dolmuş")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Geçersiz token")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Popüler kategoriler sıralaması güncellenirken hata: {str(e)}")

# Tüm mevcut kategorileri getir (admin popüler kategori ekleme için)
@app.get("/api/admin/available-categories")
async def get_available_categories(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Admin için eklenebilir kategorileri getir"""
    try:
        # Token doğrulama
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        
        # Kullanıcı bilgilerini getir
        user = users_collection.find_one({"user_id": user_id}, {"_id": 0})
        if not user or user.get("role") != "admin":
            raise HTTPException(status_code=403, detail="Bu işlem için admin yetkisi gereklidir")
        
        # Tüm oyunları getir
        games = list(games_collection.find({}, {"_id": 0}))
        
        # Mevcut popüler kategorileri getir
        existing_popular = list(popular_categories_config_collection.find({}, {"_id": 0}))
        existing_keys = set()
        for cat in existing_popular:
            key = f"{cat['game_id']}:{cat['category']}"
            if cat.get('sub_category'):
                key += f":{cat['sub_category']}"
            existing_keys.add(key)
        
        # Tüm mevcut kategorileri hesapla
        all_categories = []
        
        for game in games:
            game_id = game.get("game_id")
            game_name = game.get("name")
            game_image = game.get("image")
            
            # Ana kategoriler (subtopics)
            subtopics = game.get("subtopics", [])
            for subtopic in subtopics:
                key = f"{game_id}:{subtopic}"
                if key not in existing_keys:
                    topic_count = topics_collection.count_documents({
                        "game_id": game_id,
                        "subtopic": subtopic
                    })
                    
                    all_categories.append({
                        "game_id": game_id,
                        "game_name": game_name,
                        "game_image": game_image,
                        "category": subtopic,
                        "category_type": "subtopic",
                        "topic_count": topic_count,
                        "display_name": f"{game_name} - {subtopic}"
                    })
                
                # Alt kategoriler (sub-subtopics)
                sub_subtopics = game.get("sub_subtopics", {}).get(subtopic, [])
                for sub_subtopic in sub_subtopics:
                    key = f"{game_id}:{subtopic}:{sub_subtopic}"
                    if key not in existing_keys:
                        topic_count = topics_collection.count_documents({
                            "game_id": game_id,
                            "subtopic": subtopic,
                            "sub_subtopic": sub_subtopic
                        })
                        
                        all_categories.append({
                            "game_id": game_id,
                            "game_name": game_name,
                            "game_image": game_image,
                            "category": subtopic,
                            "sub_category": sub_subtopic,
                            "category_type": "sub_subtopic",
                            "topic_count": topic_count,
                            "display_name": f"{game_name} - {subtopic} - {sub_subtopic}"
                        })
        
        # Konu sayısına göre sırala
        all_categories.sort(key=lambda x: x["topic_count"], reverse=True)
        
        return {
            "available_categories": all_categories,
            "total_count": len(all_categories)
        }
        
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token süresi dolmuş")
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Geçersiz token")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Mevcut kategoriler alınırken hata: {str(e)}")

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