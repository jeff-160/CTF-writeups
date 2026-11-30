import string
from flask import Flask, request

app = Flask(__name__)

flag = 'DH{'
charset = string.digits + string.ascii_letters[:6]
chars = []

@app.route('/')
def index():
    global chars

    char = request.args['c']

    chars.append(char)
    chars = sorted([*{*chars}])

    print(f"Caught: {len(chars)}/{len(charset)}\n{chars}")
    
    if len(chars) == len(charset) - 1:
        correct = [*(set(charset) - set(chars))][0]

        print("Known:", flag + correct)

        if len(flag + correct) == 32 + 3:
            print("Flag", flag + correct + '}')

    return ''

if __name__ == '__main__':
    app.run('0.0.0.0', 6767)