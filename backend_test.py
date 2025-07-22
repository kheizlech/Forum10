#!/usr/bin/env python3
"""
Turkish Gaming Forum Backend API Test Suite
Tests all backend functionality including authentication, forum operations, and admin features
"""

import requests
import json
import time
from datetime import datetime

# Configuration
BASE_URL = "https://85f83eeb-985b-44e3-a6d3-5a5b49fe00c7.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

# Test data - realistic Turkish gaming forum data
TEST_USERS = {
    "gamer1": {
        "username": "KnightMaster2024",
        "email": "knightmaster@oyuncu.com",
        "password": "GuvenliSifre123!"
    },
    "gamer2": {
        "username": "ValorantPro",
        "email": "valorantpro@gaming.tr",
        "password": "EsporSifre456!"
    }
}

ADMIN_CREDENTIALS = {
    "username": "admin",
    "password": "admin123"
}

# Global variables for test state
admin_token = None
user_tokens = {}
created_topic_id = None
created_item_id = None

def print_test_header(test_name):
    print(f"\n{'='*60}")
    print(f"TESTING: {test_name}")
    print(f"{'='*60}")

def print_result(test_name, success, details=""):
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status} - {test_name}")
    if details:
        print(f"   Details: {details}")

def make_request(method, endpoint, data=None, token=None):
    """Make HTTP request with proper error handling"""
    url = f"{BASE_URL}{endpoint}"
    headers = HEADERS.copy()
    
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    try:
        if method == "GET":
            response = requests.get(url, headers=headers, timeout=10)
        elif method == "POST":
            response = requests.post(url, json=data, headers=headers, timeout=10)
        elif method == "DELETE":
            response = requests.delete(url, headers=headers, timeout=10)
        else:
            raise ValueError(f"Unsupported method: {method}")
        
        return response
    except requests.exceptions.RequestException as e:
        print(f"Request failed: {e}")
        return None

def test_user_authentication():
    """Test User Authentication System"""
    global admin_token, user_tokens
    
    print_test_header("User Authentication System")
    
    # Test 1: User Registration
    print("\n1. Testing User Registration...")
    for user_key, user_data in TEST_USERS.items():
        response = make_request("POST", "/auth/register", user_data)
        if response and response.status_code == 200:
            data = response.json()
            if "token" in data and "user" in data:
                user_tokens[user_key] = data["token"]
                print_result(f"Register {user_data['username']}", True, f"User ID: {data['user']['user_id']}")
            else:
                print_result(f"Register {user_data['username']}", False, "Missing token or user data")
        else:
            status_code = response.status_code if response else "No response"
            print_result(f"Register {user_data['username']}", False, f"Status: {status_code}")
    
    # Test 2: Admin Login
    print("\n2. Testing Admin Login...")
    response = make_request("POST", "/auth/login", ADMIN_CREDENTIALS)
    if response and response.status_code == 200:
        data = response.json()
        if "token" in data and data["user"]["role"] == "admin":
            admin_token = data["token"]
            print_result("Admin Login", True, f"Role: {data['user']['role']}")
        else:
            print_result("Admin Login", False, "Invalid admin response")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Admin Login", False, f"Status: {status_code}")
    
    # Test 3: User Login
    print("\n3. Testing User Login...")
    test_user = TEST_USERS["gamer1"]
    login_data = {"username": test_user["username"], "password": test_user["password"]}
    response = make_request("POST", "/auth/login", login_data)
    if response and response.status_code == 200:
        data = response.json()
        if "token" in data and data["user"]["role"] == "user":
            print_result("User Login", True, f"Username: {data['user']['username']}")
        else:
            print_result("User Login", False, "Invalid user response")
    else:
        status_code = response.status_code if response else "No response"
        print_result("User Login", False, f"Status: {status_code}")
    
    # Test 4: Invalid Login
    print("\n4. Testing Invalid Login...")
    invalid_data = {"username": "nonexistent", "password": "wrongpass"}
    response = make_request("POST", "/auth/login", invalid_data)
    if response and response.status_code == 401:
        print_result("Invalid Login Rejection", True, "Correctly rejected invalid credentials")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Invalid Login Rejection", False, f"Status: {status_code}")

def test_forum_data_structure():
    """Test Forum Data Structure and MongoDB Collections"""
    print_test_header("Forum Data Structure")
    
    # Test 1: Get Games List
    print("\n1. Testing Games Collection...")
    response = make_request("GET", "/games")
    if response and response.status_code == 200:
        games = response.json()
        expected_games = ["Knight Online", "Rise Online", "Valorant", "CS2", "Steam"]
        if len(games) >= 5:
            game_names = [game["name"] for game in games]
            all_present = all(name in game_names for name in expected_games)
            print_result("Games Collection", all_present, f"Found {len(games)} games: {game_names}")
            
            # Check subtopics structure
            for game in games:
                if "subtopics" in game and len(game["subtopics"]) > 0:
                    print_result(f"Subtopics for {game['name']}", True, f"Subtopics: {game['subtopics']}")
                else:
                    print_result(f"Subtopics for {game['name']}", False, "Missing subtopics")
        else:
            print_result("Games Collection", False, f"Expected 5+ games, got {len(games)}")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Games Collection", False, f"Status: {status_code}")

def test_game_management_api():
    """Test Game Management API"""
    print_test_header("Game Management API")
    
    # Test 1: Get Knight Online Topics
    print("\n1. Testing Game-Specific Topics...")
    response = make_request("GET", "/games/knight_online/topics")
    if response and response.status_code == 200:
        topics = response.json()
        print_result("Knight Online Topics", len(topics) > 0, f"Found {len(topics)} topics")
        
        # Check topic structure
        if topics:
            topic = topics[0]
            required_fields = ["topic_id", "game_id", "title", "content", "author", "subtopic"]
            has_all_fields = all(field in topic for field in required_fields)
            print_result("Topic Structure", has_all_fields, f"Fields: {list(topic.keys())}")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Knight Online Topics", False, f"Status: {status_code}")
    
    # Test 2: Subtopic Filtering
    print("\n2. Testing Subtopic Filtering...")
    response = make_request("GET", "/games/knight_online/topics?subtopic=Pazar Alanı")
    if response and response.status_code == 200:
        filtered_topics = response.json()
        if filtered_topics:
            all_correct_subtopic = all(topic["subtopic"] == "Pazar Alanı" for topic in filtered_topics)
            print_result("Subtopic Filtering", all_correct_subtopic, f"Found {len(filtered_topics)} marketplace topics")
        else:
            print_result("Subtopic Filtering", True, "No topics in this subtopic (acceptable)")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Subtopic Filtering", False, f"Status: {status_code}")

def test_topic_crud_operations():
    """Test Topic CRUD Operations"""
    global created_topic_id
    
    print_test_header("Topic CRUD Operations")
    
    if not user_tokens.get("gamer1"):
        print_result("Topic CRUD", False, "No user token available")
        return
    
    # Test 1: Create Topic
    print("\n1. Testing Topic Creation...")
    topic_data = {
        "title": "Yeni Sunucu Açılışı - Büyük Etkinlik!",
        "content": "Arkadaşlar, yeni sunucumuz açıldı! İlk 100 oyuncuya özel hediyeler var. Hemen katılın!",
        "game_id": "knight_online",
        "subtopic": "Duyurular"
    }
    
    response = make_request("POST", "/topics", topic_data, user_tokens["gamer1"])
    if response and response.status_code == 200:
        data = response.json()
        if "topic_id" in data:
            created_topic_id = data["topic_id"]
            print_result("Create Topic", True, f"Topic ID: {created_topic_id}")
        else:
            print_result("Create Topic", False, "No topic_id returned")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Create Topic", False, f"Status: {status_code}")
    
    # Test 2: Get Topic Details
    if created_topic_id:
        print("\n2. Testing Get Topic Details...")
        response = make_request("GET", f"/topics/{created_topic_id}")
        if response and response.status_code == 200:
            topic = response.json()
            if topic["title"] == topic_data["title"] and topic["game_id"] == topic_data["game_id"]:
                print_result("Get Topic Details", True, f"Title: {topic['title']}")
            else:
                print_result("Get Topic Details", False, "Topic data mismatch")
        else:
            status_code = response.status_code if response else "No response"
            print_result("Get Topic Details", False, f"Status: {status_code}")
    
    # Test 3: Reply to Topic
    if created_topic_id:
        print("\n3. Testing Reply to Topic...")
        reply_data = {
            "topic_id": created_topic_id,
            "content": "Harika haber! Ben de katılacağım. Hangi saatte etkinlik başlıyor?"
        }
        
        response = make_request("POST", f"/topics/{created_topic_id}/reply", reply_data, user_tokens["gamer1"])
        if response and response.status_code == 200:
            print_result("Reply to Topic", True, "Reply added successfully")
            
            # Verify reply was added
            response = make_request("GET", f"/topics/{created_topic_id}")
            if response and response.status_code == 200:
                topic = response.json()
                if "replies" in topic and len(topic["replies"]) > 0:
                    print_result("Reply Verification", True, f"Found {len(topic['replies'])} replies")
                else:
                    print_result("Reply Verification", False, "Reply not found in topic")
        else:
            status_code = response.status_code if response else "No response"
            print_result("Reply to Topic", False, f"Status: {status_code}")

def test_user_profile_inventory():
    """Test User Profile & Inventory System"""
    global created_item_id
    
    print_test_header("User Profile & Inventory System")
    
    if not user_tokens.get("gamer1"):
        print_result("Profile & Inventory", False, "No user token available")
        return
    
    # Test 1: Get User Profile
    print("\n1. Testing Get User Profile...")
    response = make_request("GET", "/profile", token=user_tokens["gamer1"])
    if response and response.status_code == 200:
        profile = response.json()
        required_fields = ["user_id", "username", "email", "inventory"]
        has_all_fields = all(field in profile for field in required_fields)
        print_result("Get Profile", has_all_fields, f"Username: {profile.get('username')}")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Get Profile", False, f"Status: {status_code}")
    
    # Test 2: Add Inventory Item
    print("\n2. Testing Add Inventory Item...")
    item_data = {
        "game_name": "Knight Online",
        "item_name": "Ejder Kılıcı +15",
        "description": "Nadir bulunan efsanevi silah. Yüksek hasar ve büyülü özellikler.",
        "rarity": "Efsanevi"
    }
    
    response = make_request("POST", "/profile/inventory", item_data, user_tokens["gamer1"])
    if response and response.status_code == 200:
        print_result("Add Inventory Item", True, f"Added: {item_data['item_name']}")
        
        # Get updated profile to verify item was added
        response = make_request("GET", "/profile", token=user_tokens["gamer1"])
        if response and response.status_code == 200:
            profile = response.json()
            if "inventory" in profile and len(profile["inventory"]) > 0:
                # Find the item we just added
                for item in profile["inventory"]:
                    if item["item_name"] == item_data["item_name"]:
                        created_item_id = item["item_id"]
                        print_result("Inventory Item Verification", True, f"Item ID: {created_item_id}")
                        break
                else:
                    print_result("Inventory Item Verification", False, "Added item not found")
            else:
                print_result("Inventory Item Verification", False, "No inventory items found")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Add Inventory Item", False, f"Status: {status_code}")
    
    # Test 3: Remove Inventory Item
    if created_item_id:
        print("\n3. Testing Remove Inventory Item...")
        response = make_request("DELETE", f"/profile/inventory/{created_item_id}", token=user_tokens["gamer1"])
        if response and response.status_code == 200:
            print_result("Remove Inventory Item", True, f"Removed item: {created_item_id}")
            
            # Verify item was removed
            response = make_request("GET", "/profile", token=user_tokens["gamer1"])
            if response and response.status_code == 200:
                profile = response.json()
                item_still_exists = any(item["item_id"] == created_item_id for item in profile.get("inventory", []))
                print_result("Item Removal Verification", not item_still_exists, "Item successfully removed")
        else:
            status_code = response.status_code if response else "No response"
            print_result("Remove Inventory Item", False, f"Status: {status_code}")

def test_admin_panel_backend():
    """Test Admin Panel Backend"""
    print_test_header("Admin Panel Backend")
    
    if not admin_token:
        print_result("Admin Panel", False, "No admin token available")
        return
    
    # Test 1: Get All Users (Admin Only)
    print("\n1. Testing Get All Users (Admin Access)...")
    response = make_request("GET", "/admin/users", token=admin_token)
    if response and response.status_code == 200:
        users = response.json()
        print_result("Admin Get Users", len(users) > 0, f"Found {len(users)} users")
        
        # Verify admin user exists
        admin_user = next((user for user in users if user["username"] == "admin"), None)
        if admin_user and admin_user["role"] == "admin":
            print_result("Admin User Verification", True, "Admin user found with correct role")
        else:
            print_result("Admin User Verification", False, "Admin user not found or incorrect role")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Admin Get Users", False, f"Status: {status_code}")
    
    # Test 2: Non-Admin Access Denial
    print("\n2. Testing Non-Admin Access Denial...")
    if user_tokens.get("gamer1"):
        response = make_request("GET", "/admin/users", token=user_tokens["gamer1"])
        if response and response.status_code == 403:
            print_result("Non-Admin Access Denial", True, "Correctly denied non-admin access")
        else:
            status_code = response.status_code if response else "No response"
            print_result("Non-Admin Access Denial", False, f"Status: {status_code}")
    
    # Test 3: Delete Topic (Admin Only)
    if created_topic_id:
        print("\n3. Testing Admin Delete Topic...")
        response = make_request("DELETE", f"/admin/topics/{created_topic_id}", token=admin_token)
        if response and response.status_code == 200:
            print_result("Admin Delete Topic", True, f"Deleted topic: {created_topic_id}")
            
            # Verify topic was deleted
            response = make_request("GET", f"/topics/{created_topic_id}")
            if response and response.status_code == 404:
                print_result("Topic Deletion Verification", True, "Topic successfully deleted")
            else:
                print_result("Topic Deletion Verification", False, "Topic still exists")
        else:
            status_code = response.status_code if response else "No response"
            print_result("Admin Delete Topic", False, f"Status: {status_code}")

def run_all_tests():
    """Run all backend tests"""
    print("🎮 Turkish Gaming Forum Backend API Test Suite")
    print(f"Testing against: {BASE_URL}")
    print(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    try:
        # Run tests in order
        test_user_authentication()
        test_forum_data_structure()
        test_game_management_api()
        test_topic_crud_operations()
        test_user_profile_inventory()
        test_admin_panel_backend()
        
        print(f"\n{'='*60}")
        print("🏁 ALL TESTS COMPLETED")
        print(f"Finished at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"{'='*60}")
        
    except Exception as e:
        print(f"\n❌ CRITICAL ERROR: {e}")
        print("Test suite terminated unexpectedly")

if __name__ == "__main__":
    run_all_tests()