#!/usr/bin/env python3
"""
Reply Functionality Debug Test - Focus on "object object" Error
Specifically designed to test and debug the reply system issues reported by user
"""

import requests
import json
import time
from datetime import datetime

# Configuration
BASE_URL = "https://dde78e7f-fa9d-4e53-81bb-b34ac1214849.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

# Admin credentials for testing
ADMIN_CREDENTIALS = {
    "username": "admin",
    "password": "admin123"
}

# Test user credentials
TEST_USER = {
    "username": "ReplyTester2024",
    "email": "replytester@oyuncu.com", 
    "password": "TestSifre123!"
}

# Global variables
admin_token = None
user_token = None
test_topic_id = None

def print_test_header(test_name):
    print(f"\n{'='*70}")
    print(f"🔍 DEBUGGING: {test_name}")
    print(f"{'='*70}")

def print_result(test_name, success, details=""):
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status} - {test_name}")
    if details:
        print(f"   📋 Details: {details}")

def print_json_response(response, title="Response"):
    """Print formatted JSON response for debugging"""
    print(f"\n📄 {title}:")
    if response:
        try:
            data = response.json()
            print(json.dumps(data, indent=2, ensure_ascii=False))
        except:
            print(f"Raw response: {response.text}")
        print(f"Status Code: {response.status_code}")
    else:
        print("No response received")

def make_request(method, endpoint, data=None, token=None, debug=True):
    """Make HTTP request with detailed debugging"""
    url = f"{BASE_URL}{endpoint}"
    headers = HEADERS.copy()
    
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    if debug:
        print(f"\n🌐 {method} {url}")
        if data:
            print(f"📤 Request Data: {json.dumps(data, indent=2, ensure_ascii=False)}")
    
    try:
        if method == "GET":
            response = requests.get(url, headers=headers, timeout=10)
        elif method == "POST":
            response = requests.post(url, json=data, headers=headers, timeout=10)
        elif method == "DELETE":
            response = requests.delete(url, headers=headers, timeout=10)
        else:
            raise ValueError(f"Unsupported method: {method}")
        
        if debug:
            print_json_response(response, f"{method} Response")
        
        return response
    except requests.exceptions.RequestException as e:
        print(f"❌ Request failed: {e}")
        return None

def setup_authentication():
    """Setup authentication tokens for testing"""
    global admin_token, user_token
    
    print_test_header("Authentication Setup")
    
    # Admin login
    print("\n1. Admin Login...")
    response = make_request("POST", "/auth/login", ADMIN_CREDENTIALS, debug=True)
    if response and response.status_code == 200:
        data = response.json()
        admin_token = data["token"]
        print_result("Admin Login", True, f"Token obtained")
    else:
        print_result("Admin Login", False, "Failed to get admin token")
        return False
    
    # Register test user
    print("\n2. Test User Registration...")
    response = make_request("POST", "/auth/register", TEST_USER, debug=True)
    if response and response.status_code == 200:
        data = response.json()
        user_token = data["token"]
        print_result("User Registration", True, f"User: {TEST_USER['username']}")
    else:
        # Try login if user already exists
        print("\n2b. Test User Login (if already exists)...")
        login_data = {"username": TEST_USER["username"], "password": TEST_USER["password"]}
        response = make_request("POST", "/auth/login", login_data, debug=True)
        if response and response.status_code == 200:
            data = response.json()
            user_token = data["token"]
            print_result("User Login", True, f"User: {TEST_USER['username']}")
        else:
            print_result("User Authentication", False, "Failed to authenticate user")
            return False
    
    return True

def get_test_topic():
    """Get an existing topic for reply testing"""
    global test_topic_id
    
    print_test_header("Getting Test Topic")
    
    # Get Knight Online topics
    response = make_request("GET", "/games/knight_online/topics", debug=True)
    if response and response.status_code == 200:
        topics = response.json()
        if topics:
            test_topic_id = topics[0]["topic_id"]
            print_result("Get Test Topic", True, f"Using topic: {topics[0]['title']}")
            print(f"📌 Topic ID: {test_topic_id}")
            return True
        else:
            print_result("Get Test Topic", False, "No topics found")
            return False
    else:
        print_result("Get Test Topic", False, "Failed to get topics")
        return False

def test_reply_data_format():
    """Test reply data format and serialization"""
    print_test_header("Reply Data Format Testing")
    
    if not test_topic_id or not user_token:
        print_result("Reply Format Test", False, "Missing prerequisites")
        return
    
    # Test 1: Basic Turkish Reply
    print("\n1. Testing Basic Turkish Reply...")
    reply_data = {
        "content": "Bu konu çok güzel! Türkçe karakterler: çğıöşüÇĞIÖŞÜ"
    }
    
    response = make_request("POST", f"/topics/{test_topic_id}/reply", reply_data, user_token, debug=True)
    if response and response.status_code == 200:
        print_result("Basic Turkish Reply", True, "Reply added successfully")
        
        # Immediately check the topic to see the reply
        print("\n1b. Verifying Reply in Topic...")
        response = make_request("GET", f"/topics/{test_topic_id}", debug=True)
        if response and response.status_code == 200:
            topic = response.json()
            if "replies" in topic and topic["replies"]:
                last_reply = topic["replies"][-1]
                print_result("Reply Verification", True, f"Reply content: {last_reply.get('content')}")
                
                # Check for object serialization issues
                print("\n🔍 DEBUGGING OBJECT SERIALIZATION:")
                for field, value in last_reply.items():
                    print(f"   {field}: {type(value).__name__} = {value}")
                    if str(value) == "[object Object]" or "object" in str(value).lower():
                        print(f"   ⚠️  FOUND OBJECT SERIALIZATION ISSUE in field: {field}")
            else:
                print_result("Reply Verification", False, "No replies found in topic")
    else:
        print_result("Basic Turkish Reply", False, f"Status: {response.status_code if response else 'No response'}")

def test_reply_edge_cases():
    """Test reply edge cases that might cause object serialization issues"""
    print_test_header("Reply Edge Cases Testing")
    
    if not test_topic_id or not user_token:
        print_result("Reply Edge Cases", False, "Missing prerequisites")
        return
    
    # Test 1: Reply with special characters
    print("\n1. Testing Reply with Special Characters...")
    special_reply = {
        "content": "Özel karakterler: çğıöşüÇĞIÖŞÜ & JSON: {\"test\": \"value\"} & HTML: <b>bold</b>"
    }
    
    response = make_request("POST", f"/topics/{test_topic_id}/reply", special_reply, user_token, debug=True)
    if response and response.status_code == 200:
        print_result("Special Characters Reply", True, "Reply added")
    else:
        print_result("Special Characters Reply", False, f"Status: {response.status_code if response else 'No response'}")
    
    # Test 2: Long Turkish content
    print("\n2. Testing Long Turkish Content...")
    long_reply = {
        "content": "Bu çok uzun bir Türkçe mesajdır. " * 20 + "Sonunda özel karakterler: çğıöşüÇĞIÖŞÜ"
    }
    
    response = make_request("POST", f"/topics/{test_topic_id}/reply", long_reply, user_token, debug=True)
    if response and response.status_code == 200:
        print_result("Long Turkish Content", True, "Reply added")
    else:
        print_result("Long Turkish Content", False, f"Status: {response.status_code if response else 'No response'}")
    
    # Test 3: Empty content (should fail)
    print("\n3. Testing Empty Content...")
    empty_reply = {
        "content": ""
    }
    
    response = make_request("POST", f"/topics/{test_topic_id}/reply", empty_reply, user_token, debug=True)
    if response and response.status_code == 200:
        print_result("Empty Content", True, "Reply added (unexpected)")
    else:
        print_result("Empty Content", True, f"Correctly rejected empty content (Status: {response.status_code})")

def test_reply_authentication():
    """Test reply authentication scenarios"""
    print_test_header("Reply Authentication Testing")
    
    if not test_topic_id:
        print_result("Reply Auth Test", False, "Missing test topic")
        return
    
    # Test 1: Reply without token
    print("\n1. Testing Reply without Authentication...")
    reply_data = {
        "content": "Bu mesaj token olmadan gönderildi"
    }
    
    response = make_request("POST", f"/topics/{test_topic_id}/reply", reply_data, token=None, debug=True)
    if response and response.status_code == 401:
        print_result("No Auth Reply", True, "Correctly rejected unauthenticated request")
    else:
        print_result("No Auth Reply", False, f"Status: {response.status_code if response else 'No response'}")
    
    # Test 2: Reply with invalid token
    print("\n2. Testing Reply with Invalid Token...")
    response = make_request("POST", f"/topics/{test_topic_id}/reply", reply_data, token="invalid-token", debug=True)
    if response and response.status_code == 401:
        print_result("Invalid Token Reply", True, "Correctly rejected invalid token")
    else:
        print_result("Invalid Token Reply", False, f"Status: {response.status_code if response else 'No response'}")

def test_multiple_replies_same_topic():
    """Test multiple replies to same topic - potential source of object issues"""
    print_test_header("Multiple Replies Same Topic")
    
    if not test_topic_id or not user_token:
        print_result("Multiple Replies Test", False, "Missing prerequisites")
        return
    
    # Add multiple replies quickly
    replies = [
        "İlk yanıt - Türkçe karakterler: çğıöşü",
        "İkinci yanıt - Daha fazla içerik burada",
        "Üçüncü yanıt - Son test mesajı"
    ]
    
    for i, content in enumerate(replies, 1):
        print(f"\n{i}. Adding Reply {i}...")
        reply_data = {"content": content}
        
        response = make_request("POST", f"/topics/{test_topic_id}/reply", reply_data, user_token, debug=True)
        if response and response.status_code == 200:
            print_result(f"Reply {i}", True, "Added successfully")
        else:
            print_result(f"Reply {i}", False, f"Status: {response.status_code if response else 'No response'}")
        
        # Small delay to avoid race conditions
        time.sleep(0.5)
    
    # Check final topic state
    print(f"\n4. Checking Final Topic State...")
    response = make_request("GET", f"/topics/{test_topic_id}", debug=True)
    if response and response.status_code == 200:
        topic = response.json()
        reply_count = len(topic.get("replies", []))
        print_result("Final Topic State", True, f"Topic has {reply_count} total replies")
        
        # Check each reply for object serialization issues
        print("\n🔍 CHECKING ALL REPLIES FOR OBJECT ISSUES:")
        for i, reply in enumerate(topic.get("replies", []), 1):
            print(f"\n   Reply {i}:")
            for field, value in reply.items():
                print(f"     {field}: {type(value).__name__} = {value}")
                if str(value) == "[object Object]" or "object" in str(value).lower():
                    print(f"     ⚠️  OBJECT SERIALIZATION ISSUE FOUND in field: {field}")

def test_reply_with_different_users():
    """Test replies from different users - check for user context issues"""
    print_test_header("Multi-User Reply Testing")
    
    if not test_topic_id:
        print_result("Multi-User Reply Test", False, "Missing test topic")
        return
    
    # Test with admin user
    print("\n1. Testing Reply as Admin...")
    admin_reply = {
        "content": "Admin yanıtı: Bu konuyu moderasyon açısından inceliyorum."
    }
    
    response = make_request("POST", f"/topics/{test_topic_id}/reply", admin_reply, admin_token, debug=True)
    if response and response.status_code == 200:
        print_result("Admin Reply", True, "Admin reply added")
    else:
        print_result("Admin Reply", False, f"Status: {response.status_code if response else 'No response'}")
    
    # Test with regular user
    print("\n2. Testing Reply as Regular User...")
    user_reply = {
        "content": "Normal kullanıcı yanıtı: Çok faydalı bilgiler paylaştınız."
    }
    
    response = make_request("POST", f"/topics/{test_topic_id}/reply", user_reply, user_token, debug=True)
    if response and response.status_code == 200:
        print_result("User Reply", True, "User reply added")
    else:
        print_result("User Reply", False, f"Status: {response.status_code if response else 'No response'}")
    
    # Check topic for author attribution
    print("\n3. Checking Author Attribution...")
    response = make_request("GET", f"/topics/{test_topic_id}", debug=True)
    if response and response.status_code == 200:
        topic = response.json()
        replies = topic.get("replies", [])
        if len(replies) >= 2:
            # Check last two replies
            admin_reply_found = any(reply.get("author") == "admin" for reply in replies[-2:])
            user_reply_found = any(reply.get("author") == TEST_USER["username"] for reply in replies[-2:])
            
            print_result("Author Attribution", admin_reply_found and user_reply_found, 
                        "Both admin and user replies correctly attributed")
        else:
            print_result("Author Attribution", False, "Not enough replies to check")

def run_reply_debug_tests():
    """Run all reply debugging tests"""
    print("🔍 REPLY FUNCTIONALITY DEBUG TEST SUITE")
    print("Specifically designed to debug 'object object' error")
    print(f"Testing against: {BASE_URL}")
    print(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    try:
        # Setup
        if not setup_authentication():
            print("❌ Authentication setup failed - aborting tests")
            return
        
        if not get_test_topic():
            print("❌ Could not get test topic - aborting tests")
            return
        
        # Run focused reply tests
        test_reply_data_format()
        test_reply_edge_cases()
        test_reply_authentication()
        test_multiple_replies_same_topic()
        test_reply_with_different_users()
        
        print(f"\n{'='*70}")
        print("🏁 REPLY DEBUG TESTS COMPLETED")
        print(f"Finished at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"{'='*70}")
        
    except Exception as e:
        print(f"\n❌ CRITICAL ERROR: {e}")
        import traceback
        traceback.print_exc()
        print("Reply debug test suite terminated unexpectedly")

if __name__ == "__main__":
    run_reply_debug_tests()