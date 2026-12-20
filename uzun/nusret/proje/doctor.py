#!/usr/bin/env python3
"""Check that this machine can build a video.  usage: python doctor.py   (exit code 1 if something required is missing)"""
import importlib, os, re, shutil, subprocess, sys

ok = True


def line(name, good, info, required=True):
    global ok
    mark = "OK  " if good else ("FAIL" if required else "warn")
    if not good and required:
        ok = False
    print(f"[{mark}] {name:16s} {info}")


def run(cmd):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=30).stdout.strip()
    except Exception:
        return ""


v = run(["node", "-v"])
m = re.match(r"v(\d+)\.(\d+)", v or "")
line("node >= 22.6", bool(m) and (int(m[1]), int(m[2])) >= (22, 6), v or "not found (https://nodejs.org)")
line("python >= 3.9", sys.version_info >= (3, 9), sys.version.split()[0])
for mod, req in (("numpy", True), ("PIL", True), ("faster_whisper", False)):
    try:
        importlib.import_module(mod); line(mod, True, "installed", req)
    except Exception:
        hint = {"PIL": "pip install pillow", "numpy": "pip install numpy", "faster_whisper": "optional: pip install faster-whisper (better word timing)"}[mod]
        line(mod, False, hint, req)
for exe in ("ffmpeg", "ffprobe"):
    p = shutil.which(exe)
    line(exe, bool(p), p or "not found (https://ffmpeg.org, on Windows: winget install Gyan.FFmpeg)")
if shutil.which("ffmpeg"):
    filters = run(["ffmpeg", "-hide_banner", "-filters"])
    line("ffmpeg libass", " subtitles " in filters or "subtitles" in filters, "needed only for burned-in captions", False)
chrome = os.environ.get("CHROME_PATH")
cands = [chrome] if chrome else []
if os.name == "nt":
    for k in ("PROGRAMFILES", "PROGRAMFILES(X86)", "LOCALAPPDATA"):
        if os.environ.get(k):
            cands += [os.path.join(os.environ[k], "Google", "Chrome", "Application", "chrome.exe"), os.path.join(os.environ[k], "Microsoft", "Edge", "Application", "msedge.exe")]
elif sys.platform == "darwin":
    cands += ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium"]
else:
    cands += [shutil.which(x) or "" for x in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser")]
found = next((c for c in cands if c and os.path.exists(c)), None)
line("chrome/chromium", bool(found), found or "install Chrome, or run: npx playwright install chromium", False)
pw = subprocess.run(["node", "-e", "require.resolve('playwright-core')"], capture_output=True, cwd=os.getcwd()).returncode == 0
line("playwright-core", pw, "found" if pw else "not in this folder: run doctor inside a project made by setup.py (it installs it), or npm i playwright-core", False)
print("\nall required tools present" if ok else "\nsomething required is missing (see FAIL lines)")
sys.exit(0 if ok else 1)
