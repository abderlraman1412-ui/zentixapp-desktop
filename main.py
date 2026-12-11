import os
import sys
import json
import shutil
import subprocess
import time
import urllib.request
import uuid
import webview


def resource_path(relative_path):
    candidates = []
    if getattr(sys, 'frozen', False):
        exe_dir = os.path.dirname(sys.executable)
        candidates.append(os.path.join(exe_dir, relative_path))
        candidates.append(os.path.join(exe_dir, "_internal", relative_path))
        meipass = getattr(sys, "_MEIPASS", None)
        if meipass:
            candidates.append(os.path.join(meipass, relative_path))
    else:
        candidates.append(os.path.join(os.path.abspath("."), relative_path))

    for path in candidates:
        if os.path.exists(path):
            return path
    return candidates[0]


APP_DATA_DIR = os.path.join(os.getenv('LOCALAPPDATA') or os.path.expanduser('~'), 'ZentixApp')
LOCAL_VER_FILE = os.path.join(APP_DATA_DIR, 'version.json')
os.makedirs(APP_DATA_DIR, exist_ok=True)

if getattr(sys, 'frozen', False):
    EXTERNAL_PUBLIC = os.path.join(APP_DATA_DIR, 'public')
    if not os.path.exists(EXTERNAL_PUBLIC):
        src_public = resource_path('public')
        if os.path.exists(src_public):
            shutil.copytree(src_public, EXTERNAL_PUBLIC)
        else:
            os.makedirs(EXTERNAL_PUBLIC, exist_ok=True)
else:
    EXTERNAL_PUBLIC = resource_path('public')


GITHUB_RAW = "https://raw.githubusercontent.com/abderlraman1412-ui/zentixapp-desktop/refs/heads/main"


def update_from_github():
    try:
        url = f"{GITHUB_RAW}/version.json?t={int(time.time())}"
        req = urllib.request.urlopen(url, timeout=4)
        remote_data = json.loads(req.read().decode('utf-8'))

        local_ver = "0.0.0"
        if os.path.exists(LOCAL_VER_FILE):
            with open(LOCAL_VER_FILE, "r", encoding="utf-8") as f:
                local_ver = json.load(f).get("ui_version", "0.0.0")

        if remote_data.get("ui_version") != local_ver:
            for file_path in remote_data.get("files", []):
                file_url = f"{GITHUB_RAW}/public/{file_path}?t={int(time.time())}"
                dest = os.path.join(EXTERNAL_PUBLIC, file_path)
                os.makedirs(os.path.dirname(dest), exist_ok=True)
                urllib.request.urlretrieve(file_url, dest)

            with open(LOCAL_VER_FILE, "w", encoding="utf-8") as f:
                json.dump(remote_data, f, ensure_ascii=False, indent=2)
    except Exception:
        pass


update_from_github()


class DesktopApi:
    def open_site_window(self, url, title="Zentix Browser"):
        if not isinstance(url, str) or not (url.startswith("http://") or url.startswith("https://")):
            return False
        safe_title = (title or url)[:80]
        webview.create_window(
            title=safe_title,
            url=url,
            width=1200,
            height=800,
            resizable=True
        )
        return True


desktop_api = DesktopApi()

node_exe = resource_path("node.exe")
server_js = resource_path("server.js")
search_exe = resource_path("search.exe")
app_ico = resource_path("img/app.ico")

secret_token = str(uuid.uuid4())
env = os.environ.copy()
env["PUBLIC_DIR"] = EXTERNAL_PUBLIC
env["APP_SECRET"] = secret_token
env["SEARCH_EXE_PATH"] = search_exe

startupinfo = subprocess.STARTUPINFO()
startupinfo.dwFlags |= subprocess.STARTF_USESHOWWINDOW

server = subprocess.Popen(
    [node_exe, server_js],
    cwd=os.path.dirname(server_js),
    env=env,
    startupinfo=startupinfo
)
time.sleep(1.2)

webview.create_window(
    title="Zentix Search",
    url=f"http://127.0.0.1:3000/?token={secret_token}",
    maximized=True,
    js_api=desktop_api
)

webview.start(icon=app_ico if os.path.exists(app_ico) else None, private_mode=False)

try:
    server.terminate()
except Exception:
    pass
