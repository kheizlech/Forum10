#!/usr/bin/env python3
"""
Quick verification of edge cases that had timeout issues
"""

import requests
import json

BASE_URL = "https://25bc22bb-783c-48e0-bc10-1b69acb6bbc6.preview.emergentagent.com/api"
HEADERS = {"Content-Type": "application/json"}

def test_invalid_login():
    """Test invalid login returns 401"""
    print("Testing invalid login...")
    invalid_data = {"username": "nonexistent", "password": "wrongpass"}
    try:
        response = requests.post(f"{BASE_URL}/auth/login", json=invalid_data, headers=HEADERS, timeout=15)
        print(f"Status Code: {response.status_code}")
        if response.status_code == 401:
            print("✅ Invalid login correctly rejected")
            return True
        else:
            print("❌ Invalid login not properly rejected")
            return False
    except Exception as e:
        print(f"❌ Request failed: {e}")
        return False

def test_non_admin_access():
    """Test non-admin access to admin endpoints"""
    print("\nTesting non-admin access denial...")
    
    # First get a user token
    user_data = {"username": "KnightMaster2024", "password": "GuvenliSifre123!"}
    try:
        login_response = requests.post(f"{BASE_URL}/auth/login", json=user_data, headers=HEADERS, timeout=15)
        if login_response.status_code == 200:
            token = login_response.json()["token"]
            
            # Try to access admin endpoint
            admin_headers = HEADERS.copy()
            admin_headers["Authorization"] = f"Bearer {token}"
            
            response = requests.get(f"{BASE_URL}/admin/users", headers=admin_headers, timeout=15)
            print(f"Status Code: {response.status_code}")
            if response.status_code == 403:
                print("✅ Non-admin access correctly denied")
                return True
            else:
                print("❌ Non-admin access not properly denied")
                return False
        else:
            print("❌ Could not get user token")
            return False
    except Exception as e:
        print(f"❌ Request failed: {e}")
        return False

if __name__ == "__main__":
    print("🔍 Verifying Edge Cases")
    
    result1 = test_invalid_login()
    result2 = test_non_admin_access()
    
    if result1 and result2:
        print("\n✅ All edge cases working correctly!")
    else:
        print("\n❌ Some edge cases failed")