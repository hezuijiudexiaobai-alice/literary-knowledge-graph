"""本地预览服务器（可选）。

直接双击 index.html 就能使用本系统，不一定需要这个服务器。
它的用途是：在浏览器里通过 http://127.0.0.1:8765/ 访问，便于调试和手机在同一局域网内预览。
发送 Cache-Control: no-store，改完代码刷新即可看到，不会被浏览器缓存坑到。

用法：
    python tools/serve.py            # 默认 127.0.0.1:8765
    python tools/serve.py 9000       # 换端口
"""
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, fmt, *args):
        sys.stderr.write("  %s\n" % (fmt % args))


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    host = sys.argv[2] if len(sys.argv) > 2 else "127.0.0.1"
    with ThreadingHTTPServer((host, port), Handler) as httpd:
        print("预览地址：http://%s:%d/  （Ctrl+C 停止）" % (host, port))
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
