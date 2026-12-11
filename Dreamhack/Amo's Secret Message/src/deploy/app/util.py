import hmac
from hashlib import sha256
from base64 import b64decode

def generate_hmac(secret_key: str, message: str) -> str:
    return hmac.new(b64decode(secret_key), message.encode("utf-8"), sha256).hexdigest()