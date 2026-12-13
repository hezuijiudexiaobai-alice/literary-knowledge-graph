"""给页面截图（无头 Edge/Chrome），用于目视检查界面。

用法：
    python tools/screenshot.py <输出.png> [--url file:///.../index.html#/characters] [--size 1500x1000] [--wait 2500]
不传 --url 时默认截取项目首页。
"""
import argparse
import os
import subprocess
import sys
import tempfile

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from run_tests import find_browser, file_url  # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--url", default=None)
    ap.add_argument("--size", default="1500x1000")
    ap.add_argument("--wait", type=int, default=2500, help="虚拟时间预算（毫秒）")
    ap.add_argument("--full", action="store_true", help="尽量截取整页（加高窗口）")
    args = ap.parse_args()
    w, h = (int(x) for x in args.size.lower().split("x"))
    if args.full:
        h = 4200
    url = args.url
    if url is None:
        url = file_url(os.path.join(ROOT, "index.html"))
    elif not url.startswith(("http://", "https://", "file://")):
        url = file_url(os.path.join(ROOT, url))
    browser = find_browser()
    profile = tempfile.mkdtemp(prefix="lkg-shot-")
    out = os.path.abspath(args.out)
    cmd = [
        browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
        "--disable-extensions", "--hide-scrollbars", "--user-data-dir=" + profile,
        "--window-size=%d,%d" % (w, h), "--virtual-time-budget=%d" % args.wait,
        "--screenshot=" + out, url,
    ]
    subprocess.run(cmd, capture_output=True, timeout=180)
    ok = os.path.exists(out) and os.path.getsize(out) > 1000
    print(("已截图：" if ok else "截图失败：") + out)
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
