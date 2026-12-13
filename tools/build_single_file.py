# -*- coding: utf-8 -*-
"""把整个系统打包成一个 HTML 文件：样式、引擎脚本、书目数据全部内联。

打包出来的文件可以单独拷走（发给别人、放进网盘），双击就能用，不需要带着 assets 和 data 文件夹。
阅读进度和笔记仍然只存在浏览器里：同一个浏览器里打开的文件夹版和单文件版会共用同一份记录（按书的 id 区分），
换一台设备或换一个浏览器就是另一份，需要时请在「阅读研究 → 导出与备份」里导出再导入。

用法：
    python tools/build_single_file.py                      # 打包书目里登记的全部书
    python tools/build_single_file.py --book monte-cristo  # 只打包某一本书
    python tools/build_single_file.py --out 我的作品.html   # 指定输出文件
输出默认放在 dist/ 目录下。
"""
import argparse
import os
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read()


def catalog():
    """从 data/books/index.js 里读出书目：[{id, title, dir, files}]。

    书目文件是固定写法的 JS 对象，这里用正则读取，省得为了打包去装 Node。
    """
    src = read(os.path.join(ROOT, "data", "books", "index.js"))
    books = []
    for m in re.finditer(r"id:\s*'([^']+)'.*?dir:\s*'([^']+)'.*?files:\s*\[([^\]]*)\]", src, re.S):
        files = re.findall(r"'([^']+)'", m.group(3))
        books.append({"id": m.group(1), "dir": m.group(2), "files": files})
    return books


def safe_js(code):
    # 内联脚本里出现 </script> 会被浏览器当成脚本结束
    return code.replace("</script", "<\\/script")


def build(only=None, out=None):
    books = [b for b in catalog() if not only or b["id"] in only]
    if not books:
        raise SystemExit("没有可打包的书。--book 写的是否是 data/books/index.js 里登记的 id？")
    embedded = [b["id"] for b in books]

    html = read(os.path.join(ROOT, "index.html"))

    # 1) 样式内联
    def css_repl(m):
        return "<style>\n" + read(os.path.join(ROOT, m.group(1))) + "\n</style>"
    html, n_css = re.subn(r'<link rel="stylesheet" href="([^"]+)">', css_repl, html)

    # 2) 脚本内联；书目文件后面紧跟各本书的数据部件
    def js_repl(m):
        path = m.group(1)
        code = "<script>\n" + safe_js(read(os.path.join(ROOT, path))) + "\n</script>"
        if path.replace("\\", "/") == "data/books/index.js":
            for b in books:
                for f in b["files"]:
                    rel = b["dir"] + f + ".js"
                    code += "\n<script>\n/* " + rel + " */\n" + safe_js(read(os.path.join(ROOT, rel))) + "\n</script>"
        return code
    html, n_js = re.subn(r'<script src="([^"]+)"></script>', js_repl, html)

    # 3) 告诉加载器：这些书的数据已经在页面里了，不用再去加载
    html, n_cfg = re.subn(r"LKG\.cfg = \{ embedded: \[[^\]]*\] \};",
                          "LKG.cfg = { embedded: [" + ", ".join("'%s'" % i for i in embedded) + "] };", html)
    if n_cfg != 1:
        raise SystemExit("index.html 里没找到 LKG.cfg 的设置，打包中止。")

    left = re.findall(r'<(?:script|link)[^>]+(?:src|href)="(?!data:)([^"]+)"', html)
    if left:
        raise SystemExit("还有外部文件没有内联：%s" % left)

    if not out:
        name = "文学知识图谱"
        if len(books) == 1:
            m = re.search(r"title:\s*'([^']+)'", read(os.path.join(ROOT, "data", "books", "index.js")))
            if m:
                name = m.group(1) + "-" + name
        out = os.path.join(ROOT, "dist", name + ".html")
    out = os.path.abspath(out)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8", newline="\n") as f:
        f.write(html)
    print("已打包 %d 本书：%s" % (len(books), "、".join(embedded)))
    print("内联样式 %d 个、脚本 %d 段" % (n_css, n_js))
    print("输出：%s（%.0f KB）" % (out, os.path.getsize(out) / 1024))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--book", action="append", help="只打包这本书（可重复）；默认全部")
    ap.add_argument("--out", help="输出文件路径")
    args = ap.parse_args()
    build(only=args.book or None, out=args.out)


if __name__ == "__main__":
    main()
