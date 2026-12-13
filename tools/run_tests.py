"""用无头浏览器运行 tests/run.html（引擎自带的浏览器测试）。

本机不需要安装 Node：只要装有 Edge 或 Chrome 即可。
用法：
    python tools/run_tests.py                 # 跑全部测试
    python tools/run_tests.py --console       # 额外打印浏览器控制台消息
退出码：全部通过为 0，否则为 1。
"""
import argparse
import html
import os
import re
import subprocess
import sys
import tempfile

sys.stdout.reconfigure(encoding="utf-8")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

BROWSERS = [
    os.path.join(os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"), "Microsoft", "Edge", "Application", "msedge.exe"),
    os.path.join(os.environ.get("ProgramFiles", r"C:\Program Files"), "Microsoft", "Edge", "Application", "msedge.exe"),
    os.path.join(os.environ.get("ProgramFiles", r"C:\Program Files"), "Google", "Chrome", "Application", "chrome.exe"),
    os.path.join(os.environ.get("ProgramFiles(x86)", r"C:\Program Files (x86)"), "Google", "Chrome", "Application", "chrome.exe"),
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
]


def find_browser():
    for path in BROWSERS:
        if os.path.exists(path):
            return path
    raise SystemExit("找不到 Edge 或 Chrome，无法运行浏览器测试。")


def file_url(path):
    path = os.path.abspath(path).replace("\\", "/")
    if os.name == "nt":
        return "file:///" + path
    return "file://" + path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--page", default=os.path.join(ROOT, "tests", "run.html"), help="要运行的测试页面")
    ap.add_argument("--console", action="store_true", help="打印浏览器控制台消息")
    ap.add_argument("--budget", type=int, default=25000, help="虚拟时间预算（毫秒）")
    ap.add_argument("--width", type=int, default=1500)
    ap.add_argument("--height", type=int, default=1000)
    args = ap.parse_args()

    browser = find_browser()
    profile = tempfile.mkdtemp(prefix="lkg-test-")
    cmd = [
        browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
        "--disable-extensions", "--user-data-dir=" + profile,
        "--window-size=%d,%d" % (args.width, args.height),
        "--virtual-time-budget=%d" % args.budget,
        "--dump-dom", file_url(args.page),
    ]
    if args.console:
        cmd.insert(1, "--enable-logging=stderr")
        cmd.insert(1, "--v=0")
    try:
        proc = subprocess.run(cmd, capture_output=True, timeout=240)
    except subprocess.TimeoutExpired:
        print("测试页面超时未完成")
        return 1
    out = proc.stdout.decode("utf-8", "replace")
    err = proc.stderr.decode("utf-8", "replace")

    m = re.search(r'<pre id="out">(.*?)</pre>', out, re.S)
    if m:
        print(html.unescape(m.group(1)))
    else:
        print("没有拿到测试输出。页面前 2000 个字符：")
        print(out[:2000])
        return 1

    if args.console:
        lines = [ln for ln in err.splitlines() if "CONSOLE" in ln or "Uncaught" in ln]
        if lines:
            print("\n----- 浏览器控制台 -----")
            for ln in lines:
                print(ln[-400:])

    # 只认 <body> 标签上的结果标记（样式表和脚本里也可能出现同样的字符串）
    passed = re.search(r'<body[^>]*\bdata-result="pass"', out) is not None
    print("\n结果：" + ("全部通过" if passed else "有失败"))
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
