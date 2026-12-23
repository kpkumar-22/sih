import urllib.request

urls = [
    "http://localhost:8080/",
    "http://localhost:8080/css/styles.css",
    "http://localhost:8080/js/data.js",
    "http://localhost:8080/js/audio.js",
    "http://localhost:8080/js/storage.js",
    "http://localhost:8080/js/game.js",
    "http://localhost:8080/js/three-scene.js",
    "http://localhost:8080/js/ui.js"
]

all_ok = True
for url in urls:
    try:
        req = urllib.request.Request(url)
        with urllib.request.urlopen(req) as resp:
            status = resp.status
            size = len(resp.read())
            print(f"HTTP {status} - {url} ({size} bytes)")
    except Exception as e:
        print(f"FAILED {url}: {e}")
        all_ok = False

if all_ok:
    print("\nSUCCESS: All web application assets served cleanly over HTTP!")
else:
    print("\nWARNING: Some assets failed to load over HTTP.")
