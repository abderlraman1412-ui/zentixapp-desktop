import sys
from cx_Freeze import setup, Executable

include_files = [
    ("public", "public"),
    ("node_modules", "node_modules"),
    ("img", "img"),
    ("server.js", "server.js"),
    ("node.exe", "node.exe"),
    ("version.json", "version.json")
]

build_exe_options = {
    "packages": ["os", "sys", "json", "shutil", "subprocess", "time", "urllib", "uuid", "webview"],
    "include_files": include_files,
    "excludes": ["tkinter", "unittest", "pygame"]
}

bdist_msi_options = {
    "upgrade_code": "{84B932A1-4B2C-4E1A-9F3D-1A2B3C4D5E6F}",
    "add_to_path": False,
    "initial_target_dir": r"[ProgramFilesFolder]\Zentix Search",
}

setup(
    name="Zentix Search",
    version="1.0.0",
    description="Zentix Desktop Application",
    author="Zentix Elementary",
    options={
        "build_exe": build_exe_options,
        "bdist_msi": bdist_msi_options,
    },
    executables=[
        Executable(
            "main.py",
            base="gui" if sys.platform == "win32" else None,
            target_name="ZentixApp.exe",
            icon="img/app.ico",
            shortcut_name="Zentix Search",
            shortcut_dir="DesktopFolder"
        )
    ]
)
