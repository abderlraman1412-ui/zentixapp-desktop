# -*- mode: python ; coding: utf-8 -*-
from PyInstaller.utils.hooks import collect_all

datas = [
    ('public', 'public'),
    ('node_modules', 'node_modules'),
    ('img', 'img'),
    ('server.js', '.'),
    ('search.exe', '.'),
    ('version.json', '.'),
]

binaries = [
    ('node.exe', '.'),
]

hiddenimports = []

wv_datas, wv_binaries, wv_hidden = collect_all('webview')
datas += wv_datas
binaries += wv_binaries
hiddenimports += wv_hidden

a = Analysis(
    ['main.py'],
    pathex=['.'],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='Zentix Search',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=False,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon='img/app.ico',
)
