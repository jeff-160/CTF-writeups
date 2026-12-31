## baby-htmx  

<img src="chall.png" width=600>

```
Vulnerability chain:
  1. `disable-scripting` only blocks hyperscript's `_`/`data-script` attrs,
     never htmx.
  2. DOMPurify (default config) strips `hx-*`/`_` attrs but always allows
     `data-*` attrs, and htmx treats `data-hx-*` identically to `hx-*`.
  3. `GET /?share=...&mode=raw` echoes the memo completely unsanitized.
  4. The `<meta name="htmx-config">` sets `inlineScriptNonce` to the
     current response's CSP nonce, so any <script> htmx swaps in from an
     ajax response (e.g. the raw endpoint) gets auto-nonced and executes
     despite the strict `script-src 'self' 'nonce-...'` CSP.
  5. Exfiltration via `location.href = ...` is a navigation, not a fetch,
     so `connect-src 'self'` does not block it.
```

Flag: `DH{_Hyp3R_hYPe_FE__c563f979f3c33d5d}`