# -*- coding: utf-8 -*-
"""用无头 Edge 以 file:// 方式打开页面（等同于双击打开），检查各页是否真的渲染出来。

    python tools/check_file_open.py                     # 检查 index.html
    python tools/check_file_open.py --target dist/xxx.html   # 另外检查单文件打包版

每组依次打开：不带 # 的首页、人物图谱、事件图谱、阅读研究。任何一页没渲染、报错或缺内容都算失败。
"""
import argparse
import os
import re
import subprocess
import sys
import tempfile

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "tools"))
import run_tests as rt  # noqa: E402

CASES = [
    ("地址不带 # 的首页（等于双击打开）", "", ['class="stats"', ">43<", ">117<", "数据从哪里来"]),
    ("人物图谱", "#/characters", ['class="canvas"', "唐泰斯", 'class="legend"']),
    ("事件图谱", "#/events", ['class="canvas"', "事件时间线"]),
    ("阅读研究", "#/reader", ["我读到哪里了"]),
]


def check(path, dump_dir):
    browser = rt.find_browser()
    ok = True
    for i, (label, hash_part, marks) in enumerate(CASES):
        profile = tempfile.mkdtemp(prefix="lkg-open-")
        proc = subprocess.run([
            browser, "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
            "--disable-extensions", "--user-data-dir=" + profile, "--window-size=1440,900",
            "--virtual-time-budget=8000", "--dump-dom", rt.file_url(path) + hash_part,
        ], capture_output=True, timeout=180)
        out = proc.stdout.decode("utf-8", "replace")
        if dump_dir:
            with open(os.path.join(dump_dir, "dom%d.html" % i), "w", encoding="utf-8") as f:
                f.write(out)
        main = re.search(r'<main id="main"[^>]*>(.*)</main>', out, re.S)
        body = main.group(1) if main else ""
        title = re.search(r"<title>(.*?)</title>", out, re.S)
        crash = "这个页面渲染时出了错" in body or 'class="banner banner-error"' in body
        fatal = re.search(r'<div id="fatal" class="fatal hidden"', out) is None
        empty = len(body.strip()) < 500
        missing = [m for m in marks if m not in body]
        passed = not missing and not crash and not empty and not fatal
        ok = ok and passed
        print("%s %s" % ("PASS" if passed else "FAIL", label))
        print("   <title>：%s；#main 长度 %d；图谱节点 %d" % (title.group(1) if title else "", len(body), len(re.findall(r'<g class="node', body))))
        if crash:
            m = re.search(r'<pre class="crash">(.*?)</pre>', body, re.S)
            print("   页面崩溃：", (m.group(1)[:300] if m else "数据加载失败"))
        if missing:
            print("   缺少：", missing)
    return ok


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--target", action="append", help="另外要检查的 HTML 文件，可重复（比如 dist 里的单文件版）")
    ap.add_argument("--dump", help="把渲染后的 DOM 存到这个目录，便于排查")
    args = ap.parse_args()
    dump_dir = None
    if args.dump:
        os.makedirs(args.dump, exist_ok=True)
        dump_dir = args.dump
    ok = True
    for path in [os.path.join(ROOT, "index.html")] + [os.path.join(ROOT, t) if not os.path.isabs(t) else t for t in (args.target or [])]:
        print("== %s" % os.path.relpath(path, ROOT))
        ok = check(os.path.abspath(path), dump_dir) and ok
    print("结果：%s" % ("全部通过" if ok else "有失败"))
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
