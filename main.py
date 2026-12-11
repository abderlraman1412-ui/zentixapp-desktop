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
    if getattr(sys, 'frozen', False):
        return os.path.join(os.path.dirname(sys.executable), relative_path)
    return os.path.join(os.path.abspath("."), relative_path)

# 1. إعداد مجلد البيانات الخارجي القابل للتعديل
APP_DATA_DIR = os.path.join(os.getenv('LOCALAPPDATA'), 'ZentixApp')
EXTERNAL_PUBLIC = os.path.join(APP_DATA_DIR, 'public')
LOCAL_VER_FILE = os.path.join(APP_DATA_DIR, 'version.json')

# نسخ الملفات الافتراضية المدمجة لأول مرة فقط
if not os.path.exists(EXTERNAL_PUBLIC):
    shutil.copytree(resource_path('public'), EXTERNAL_PUBLIC)

# الرابط الصحيح للمستودع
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

        if remote_data["ui_version"] != local_ver:
            for file_path in remote_data["files"]:
                file_url = f"{GITHUB_RAW}/public/{file_path}?t={int(time.time())}"
                dest = os.path.join(EXTERNAL_PUBLIC, file_path)
                os.makedirs(os.path.dirname(dest), exist_ok=True)
                urllib.request.urlretrieve(file_url, dest)
                
            with open(LOCAL_VER_FILE, "w", encoding="utf-8") as f:
                json.dump(remote_data, f)
    except Exception:
        pass

# تشغيل فحص التحديثات قبل فتح السيرفر
update_from_github()

# 2. توليد المفتاح السري وتمريره مع مسار المجلد للسيرفر
secret_token = str(uuid.uuid4())
env = os.environ.copy()
env["PUBLIC_DIR"] = EXTERNAL_PUBLIC
env["APP_SECRET"] = secret_token

startupinfo = subprocess.STARTUPINFO()
startupinfo.dwFlags |= subprocess.STARTF_USESHOWWINDOW

server = subprocess.Popen(
    [resource_path("node.exe"), resource_path("server.js")],
    env=env,
    startupinfo=startupinfo
)
time.sleep(1)

# 3. فتح نافذة البرنامج بالرابط المحمي بالمفتاح السري
webview.create_window(
    title="Zentix Search",
    url=f"http://127.0.0.1:3000/?token={secret_token}",
    maximized=True
)

webview.start(icon=resource_path("img/app.ico"), private_mode=False)

server.terminate()
