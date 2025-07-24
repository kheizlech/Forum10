#!/usr/bin/env python3
"""
Focused Admin Category Management System Test
"""

import requests
import json
import time
from datetime import datetime

# Configuration
BASE_URL = "https://f144377e-ad6c-451f-9f73-55f0908c05be.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

ADMIN_CREDENTIALS = {
    "username": "admin",
    "password": "admin123"
}

# Global variables
admin_token = None

def print_test_header(test_name):
    print(f"\n{'='*60}")
    print(f"TESTING: {test_name}")
    print(f"{'='*60}")

def print_result(test_name, success, details=""):
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status} - {test_name}")
    if details:
        print(f"   Details: {details}")

def make_request_with_method(method, endpoint, data=None, token=None):
    """Enhanced request method supporting PUT"""
    url = f"{BASE_URL}{endpoint}"
    headers = HEADERS.copy()
    
    if token:
        headers["Authorization"] = f"Bearer {token}"
    
    try:
        if method == "GET":
            response = requests.get(url, headers=headers, timeout=10)
        elif method == "POST":
            response = requests.post(url, json=data, headers=headers, timeout=10)
        elif method == "PUT":
            response = requests.put(url, json=data, headers=headers, timeout=10)
        elif method == "DELETE":
            response = requests.delete(url, headers=headers, timeout=10)
        else:
            raise ValueError(f"Unsupported method: {method}")
        
        return response
    except requests.exceptions.RequestException as e:
        print(f"Request failed: {e}")
        return None

def test_admin_login():
    """Get admin token"""
    global admin_token
    
    print_test_header("Admin Authentication")
    
    response = make_request_with_method("POST", "/auth/login", ADMIN_CREDENTIALS)
    if response and response.status_code == 200:
        data = response.json()
        if "token" in data and data["user"]["role"] == "admin":
            admin_token = data["token"]
            print_result("Admin Login", True, f"Role: {data['user']['role']}")
            return True
        else:
            print_result("Admin Login", False, "Invalid admin response")
            return False
    else:
        status_code = response.status_code if response else "No response"
        print_result("Admin Login", False, f"Status: {status_code}")
        return False

def test_admin_category_management_comprehensive():
    """Comprehensive Admin Category Management Test"""
    print_test_header("Admin Category Management System - COMPREHENSIVE TEST")
    
    if not admin_token:
        print_result("Admin Category Management", False, "No admin token available")
        return
    
    # Test 1: Admin Games API
    print("\n1. Testing Admin Games API...")
    response = make_request_with_method("GET", "/admin/games", token=admin_token)
    if response and response.status_code == 200:
        games = response.json()
        print_result("Admin Games API", len(games) >= 5, f"Found {len(games)} games")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Admin Games API", False, f"Status: {status_code}")
        return
    
    # Test 2: Add Main Category
    print("\n2. Testing Add Main Category...")
    test_category = "Test Ana Kategori"
    category_data = {"name": test_category}
    
    response = make_request_with_method("POST", "/admin/games/knight_online/subtopics", 
                                       category_data, admin_token)
    if response and response.status_code == 200:
        print_result("Add Main Category", True, f"Added: {test_category}")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Add Main Category", False, f"Status: {status_code}")
        return
    
    # Test 3: Add Sub-Category
    print("\n3. Testing Add Sub-Category...")
    test_sub_category = "Test Alt Kategori"
    sub_data = {"name": test_sub_category}
    
    response = make_request_with_method("POST", f"/admin/games/knight_online/subtopics/{test_category}/sub-subtopics", 
                                       sub_data, admin_token)
    if response and response.status_code == 200:
        print_result("Add Sub-Category", True, f"Added: {test_sub_category}")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Add Sub-Category", False, f"Status: {status_code}")
        return
    
    # Test 4: Update Main Category
    print("\n4. Testing Update Main Category...")
    new_main_name = "Güncellenmiş Ana Kategori"
    update_data = {"name": new_main_name}
    
    response = make_request_with_method("PUT", f"/admin/games/knight_online/subtopics/{test_category}", 
                                       update_data, admin_token)
    if response and response.status_code == 200:
        print_result("Update Main Category", True, f"Updated to: {new_main_name}")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Update Main Category", False, f"Status: {status_code}")
        return
    
    # Test 5: Update Sub-Category
    print("\n5. Testing Update Sub-Category...")
    new_sub_name = "Güncellenmiş Alt Kategori"
    update_sub_data = {"name": new_sub_name}
    
    response = make_request_with_method("PUT", f"/admin/games/knight_online/subtopics/{new_main_name}/sub-subtopics/{test_sub_category}", 
                                       update_sub_data, admin_token)
    if response and response.status_code == 200:
        print_result("Update Sub-Category", True, f"Updated to: {new_sub_name}")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Update Sub-Category", False, f"Status: {status_code}")
        return
    
    # Test 6: Validation Tests
    print("\n6. Testing Validation - Empty Names...")
    
    # Empty main category name
    empty_data = {"name": ""}
    response = make_request_with_method("POST", "/admin/games/knight_online/subtopics", 
                                       empty_data, admin_token)
    if response and response.status_code == 400:
        print_result("Empty Main Category Validation", True, "Correctly rejected empty name")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Empty Main Category Validation", False, f"Expected 400, got: {status_code}")
    
    # Empty sub-category name
    response = make_request_with_method("POST", f"/admin/games/knight_online/subtopics/{new_main_name}/sub-subtopics", 
                                       empty_data, admin_token)
    if response and response.status_code == 400:
        print_result("Empty Sub-Category Validation", True, "Correctly rejected empty name")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Empty Sub-Category Validation", False, f"Expected 400, got: {status_code}")
    
    # Test 7: Duplicate Name Validation
    print("\n7. Testing Duplicate Name Validation...")
    
    # Try to add existing main category
    duplicate_main = {"name": "Pazar Alanı"}  # Existing category
    response = make_request_with_method("POST", "/admin/games/knight_online/subtopics", 
                                       duplicate_main, admin_token)
    if response and response.status_code == 400:
        print_result("Duplicate Main Category Validation", True, "Correctly rejected duplicate name")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Duplicate Main Category Validation", False, f"Expected 400, got: {status_code}")
    
    # Test 8: Invalid Game ID
    print("\n8. Testing Invalid Game ID...")
    invalid_game_data = {"name": "Test Invalid Game"}
    response = make_request_with_method("POST", "/admin/games/invalid_game_id/subtopics", 
                                       invalid_game_data, admin_token)
    if response and response.status_code == 404:
        print_result("Invalid Game ID Validation", True, "Correctly rejected invalid game ID")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Invalid Game ID Validation", False, f"Expected 404, got: {status_code}")
    
    # Test 9: Delete Sub-Category
    print("\n9. Testing Delete Sub-Category...")
    response = make_request_with_method("DELETE", f"/admin/games/knight_online/subtopics/{new_main_name}/sub-subtopics/{new_sub_name}", 
                                       token=admin_token)
    if response and response.status_code == 200:
        print_result("Delete Sub-Category", True, f"Deleted: {new_sub_name}")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Delete Sub-Category", False, f"Status: {status_code}")
    
    # Test 10: Delete Main Category
    print("\n10. Testing Delete Main Category...")
    response = make_request_with_method("DELETE", f"/admin/games/knight_online/subtopics/{new_main_name}", 
                                       token=admin_token)
    if response and response.status_code == 200:
        print_result("Delete Main Category", True, f"Deleted: {new_main_name}")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Delete Main Category", False, f"Status: {status_code}")
    
    # Test 11: Verify Data Persistence
    print("\n11. Testing Data Persistence...")
    response = make_request_with_method("GET", "/admin/games", token=admin_token)
    if response and response.status_code == 200:
        games = response.json()
        knight_game = next((g for g in games if g["game_id"] == "knight_online"), None)
        if knight_game:
            # Check that our test categories are gone
            has_test_category = new_main_name in knight_game.get("subtopics", [])
            if not has_test_category:
                print_result("Data Persistence Verification", True, "Test categories properly cleaned up")
            else:
                print_result("Data Persistence Verification", False, "Test categories still exist")
        else:
            print_result("Data Persistence Verification", False, "Knight Online game not found")
    else:
        status_code = response.status_code if response else "No response"
        print_result("Data Persistence Verification", False, f"Status: {status_code}")

def run_focused_test():
    """Run focused admin category management test"""
    print("🎯 FOCUSED ADMIN CATEGORY MANAGEMENT SYSTEM TEST")
    print(f"Testing against: {BASE_URL}")
    print(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    try:
        # Login as admin
        if not test_admin_login():
            print("❌ Cannot proceed without admin authentication")
            return
        
        # Run comprehensive test
        test_admin_category_management_comprehensive()
        
        print(f"\n{'='*60}")
        print("🏁 FOCUSED TEST COMPLETED")
        print(f"Finished at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        print(f"{'='*60}")
        
    except Exception as e:
        print(f"\n❌ CRITICAL ERROR: {e}")
        print("Test terminated unexpectedly")

if __name__ == "__main__":
    run_focused_test()