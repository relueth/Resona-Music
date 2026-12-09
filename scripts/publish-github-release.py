#!/usr/bin/env python3
"""
Automated GitHub Repository & Release Publisher for Resona Music Player.
Builds the Web bundle + Android DEX + Signed APK (v1.x.x), commits changes to Git,
creates the Private GitHub repository on first run (if missing), and publishes a GitHub Release
with Resona-Music-v{versionName}.apk and version.json attached.
"""

import argparse
import glob
import os
import re
import shutil
import subprocess
import sys

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BUILD_DIR = os.path.join(BASE_DIR, "build-apk")
OUTPUT_DIR = os.path.join(BASE_DIR, "public", "downloads")
APP_VERSION_TS = os.path.join(BASE_DIR, "src", "config", "appVersion.ts")
MANIFEST_XML = os.path.join(BUILD_DIR, "AndroidManifest.xml")

DEFAULT_TOOLCHAIN = (
    r"C:\Users\kanadaken\.gemini\antigravity\brain\2e8ffd6e-ba75-4ff6-b5e1-e5e1dfaba31e\scratch\android-toolchain"
)


def find_gh_exe() -> str:
    gh = shutil.which("gh")
    if gh:
        return gh
    win_default = r"C:\Program Files\GitHub CLI\gh.exe"
    if os.path.exists(win_default):
        return win_default
    return ""


def read_current_version() -> tuple[str, int]:
    v_name = "1.1.0"
    v_code = 110
    if os.path.exists(MANIFEST_XML):
        with open(MANIFEST_XML, "r", encoding="utf-8") as f:
            txt = f.read()
        mn = re.search(r'android:versionName="([^"]+)"', txt)
        mc = re.search(r'android:versionCode="(\d+)"', txt)
        if mn:
            v_name = mn.group(1)
        if mc:
            v_code = int(mc.group(1))
    return v_name, v_code


def update_version_files(version_name: str, version_code: int, release_notes: str | None) -> None:
    if os.path.exists(MANIFEST_XML):
        with open(MANIFEST_XML, "r", encoding="utf-8") as f:
            txt = f.read()
        txt = re.sub(r'android:versionCode="\d+"', f'android:versionCode="{version_code}"', txt, count=1)
        txt = re.sub(r'android:versionName="[^"]+"', f'android:versionName="{version_name}"', txt, count=1)
        with open(MANIFEST_XML, "w", encoding="utf-8") as f:
            f.write(txt)

    if os.path.exists(APP_VERSION_TS):
        with open(APP_VERSION_TS, "r", encoding="utf-8") as f:
            ts = f.read()
        ts = re.sub(r"export const APP_VERSION_CODE = \d+;", f"export const APP_VERSION_CODE = {version_code};", ts)
        ts = re.sub(r"export const APP_VERSION_NAME = '[^']*';", f"export const APP_VERSION_NAME = '{version_name}';", ts)
        if release_notes:
            escaped = release_notes.replace("'", "\\'").replace("\n", "\\n")
            ts = re.sub(
                r"export const CURRENT_RELEASE_NOTES = .*?;",
                f"export const CURRENT_RELEASE_NOTES = '{escaped}';",
                ts,
                flags=re.DOTALL,
            )
        with open(APP_VERSION_TS, "w", encoding="utf-8") as f:
            f.write(ts)


def compile_android_and_web() -> None:
    npm_cmd = "npm.cmd" if os.name == "nt" else "npm"
    npx_cmd = "npx.cmd" if os.name == "nt" else "npx"

    print("[1/4] Checking TypeScript (tsc --noEmit)...")
    subprocess.check_call([npm_cmd, "run", "lint"], cwd=BASE_DIR)

    print("[2/4] Building Web dist bundle...")
    subprocess.check_call([npx_cmd, "vite", "build"], cwd=BASE_DIR)

    tc_dir = os.environ.get("RESONA_ANDROID_TOOLCHAIN", DEFAULT_TOOLCHAIN)
    aapt2 = os.path.join(tc_dir, "aapt2", "aapt2.exe")
    android_jar = os.path.join(tc_dir, "android.jar")
    r8_jar = os.path.join(tc_dir, "r8.jar")
    jdk_dirs = glob.glob(os.path.join(tc_dir, "jdk17", "*"))
    jdk_bin = os.path.join(jdk_dirs[0], "bin") if jdk_dirs else ""
    javac = os.path.join(jdk_bin, "javac.exe") if jdk_bin else (shutil.which("javac") or "")
    java_exe = os.path.join(jdk_bin, "java.exe") if jdk_bin else (shutil.which("java") or "")

    if os.path.exists(aapt2) and os.path.exists(android_jar) and os.path.exists(javac) and os.path.exists(r8_jar):
        print("[3/4] Compiling AndroidManifest.xml + resources + Java -> classes.dex...")
        res_compiled = os.path.join(BUILD_DIR, "res_compiled.zip")
        gen_dir = os.path.join(BUILD_DIR, "gen")
        obj_dir = os.path.join(BUILD_DIR, "obj")
        bin_dir = os.path.join(BUILD_DIR, "bin")
        unsigned_apk = os.path.join(BUILD_DIR, "unsigned.apk")

        subprocess.check_call([aapt2, "compile", "--dir", os.path.join(BUILD_DIR, "res"), "-o", res_compiled])
        subprocess.check_call([
            aapt2, "link", "-I", android_jar,
            "--manifest", MANIFEST_XML,
            "-R", res_compiled,
            "--java", gen_dir,
            "-o", unsigned_apk,
            "--auto-add-overlay",
        ])

        if os.path.exists(obj_dir):
            shutil.rmtree(obj_dir)
        os.makedirs(obj_dir, exist_ok=True)
        os.makedirs(bin_dir, exist_ok=True)

        java_files = []
        for root_dir in [gen_dir, os.path.join(BUILD_DIR, "src")]:
            for root, _, files in os.walk(root_dir):
                for fn in files:
                    if fn.endswith(".java"):
                        java_files.append(os.path.join(root, fn))

        subprocess.check_call([
            javac, "-encoding", "UTF-8", "-source", "1.8", "-target", "1.8",
            "-bootclasspath", android_jar, "-cp", android_jar, "-d", obj_dir,
        ] + java_files)

        class_files = []
        for root, _, files in os.walk(obj_dir):
            for fn in files:
                if fn.endswith(".class"):
                    class_files.append(os.path.join(root, fn))

        subprocess.check_call([
            java_exe, "-cp", r8_jar, "com.android.tools.r8.D8",
            "--min-api", "21", "--lib", android_jar, "--output", bin_dir,
        ] + class_files)
        shutil.copyfile(os.path.join(bin_dir, "classes.dex"), os.path.join(BUILD_DIR, "classes.dex"))
    else:
        print("[3/4] Note: Android toolchain not found at", tc_dir, "- reusing prebuilt classes.dex.")

    print("[4/4] Packaging & signing APK...")
    subprocess.check_call([sys.executable, os.path.join(BASE_DIR, "scripts", "build-resona-apk.py")], cwd=BASE_DIR)


def run_git(args: list[str], check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(["git"] + args, cwd=BASE_DIR, text=True, capture_output=True, check=check)


def main() -> int:
    parser = argparse.ArgumentParser(description="Build & publish Resona APK to GitHub Releases")
    parser.add_argument("--version-name", help="Set semantic version (e.g. 1.2.0)")
    parser.add_argument("--version-code", type=int, help="Set integer Android versionCode (e.g. 120)")
    parser.add_argument("--notes", help="Release notes text")
    parser.add_argument("--repo-name", default="Resona-Music", help="GitHub repo name if creating origin")
    parser.add_argument("--public", action="store_true", help="Create public repo (default: private)")
    parser.add_argument("--skip-build", action="store_true", help="Skip compilation and use existing APK")
    args = parser.parse_args()

    gh = find_gh_exe()
    if not gh:
        print("ERROR: GitHub CLI (gh) not found. Install via winget install --id GitHub.cli", file=sys.stderr)
        return 1

    cur_name, cur_code = read_current_version()
    v_name = args.version_name or cur_name
    v_code = args.version_code or cur_code
    if args.version_name and not args.version_code:
        parts = [int(p) for p in re.findall(r"\d+", v_name)[:3]]
        while len(parts) < 3:
            parts.append(0)
        v_code = parts[0] * 100 + parts[1] * 10 + parts[2]

    if args.version_name or args.version_code or args.notes:
        update_version_files(v_name, v_code, args.notes)

    if not args.skip_build:
        compile_android_and_web()

    apk_path = os.path.join(OUTPUT_DIR, f"Resona-Music-v{v_name}.apk")
    vjson_path = os.path.join(OUTPUT_DIR, "version.json")
    if not os.path.exists(apk_path):
        print(f"ERROR: APK missing at {apk_path}", file=sys.stderr)
        return 1

    # Verify GitHub CLI auth
    auth = subprocess.run([gh, "auth", "status"], cwd=BASE_DIR, text=True, capture_output=True)
    if auth.returncode != 0:
        print("ERROR: GitHub CLI is not logged in yet.")
        print(f'Run once in terminal: "{gh}" auth login')
        return 2

    # Ensure git repo & commit
    if not os.path.exists(os.path.join(BASE_DIR, ".git")):
        subprocess.check_call(["git", "init", "-b", "main"], cwd=BASE_DIR)

    subprocess.check_call(["git", "add", "-A"], cwd=BASE_DIR)
    status = run_git(["status", "--porcelain"]).stdout.strip()
    if status:
        subprocess.check_call(["git", "commit", "-m", f"Release v{v_name} (build {v_code})"], cwd=BASE_DIR)

    # Ensure remote origin exists (create Private repo by default)
    remotes = run_git(["remote"]).stdout.split()
    if "origin" not in remotes:
        visibility = "--public" if args.public else "--private"
        print(f"Creating GitHub repository ({visibility}) '{args.repo_name}' and pushing...")
        subprocess.check_call(
            [gh, "repo", "create", args.repo_name, visibility, "--source=.", "--remote=origin", "--push"],
            cwd=BASE_DIR,
        )
    else:
        subprocess.check_call(["git", "push", "-u", "origin", "HEAD:main"], cwd=BASE_DIR)

    tag = f"v{v_name}"
    notes = args.notes or f"Resona Music {tag} (build {v_code})"
    release_check = subprocess.run([gh, "release", "view", tag], cwd=BASE_DIR, capture_output=True, text=True)

    files_to_upload = [apk_path]
    if os.path.exists(vjson_path):
        files_to_upload.append(vjson_path)

    if release_check.returncode == 0:
        print(f"Updating existing GitHub Release {tag}...")
        subprocess.check_call([gh, "release", "upload", tag, "--clobber"] + files_to_upload, cwd=BASE_DIR)
    else:
        print(f"Creating GitHub Release {tag}...")
        subprocess.check_call(
            [gh, "release", "create", tag] + files_to_upload + ["--title", f"Resona Music {tag}", "--notes", notes],
            cwd=BASE_DIR,
        )

    print(f"SUCCESS: Published Resona Music {tag} to GitHub Releases!")
    return 0


if __name__ == "__main__":
    sys.exit(main())
