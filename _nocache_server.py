import functools
import http.server
import socketserver

PORT = 8743
DIRECTORY = "/Users/jimmy.varghese/Documents/art/purpose/site"


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        super().end_headers()


Handler = functools.partial(NoCacheHandler, directory=DIRECTORY)

with socketserver.TCPServer(("", PORT), Handler) as httpd:
    print(f"serving {DIRECTORY} on port {PORT}")
    httpd.serve_forever()
