"""Serves video3/art to the browser pane with CORS + Private Network Access headers, so a page can fetch the images
and hand them to its own upload field. Local only, never deployed.  usage: py artserve.py [port]"""
import http.server, pathlib, sys

ART = pathlib.Path(__file__).resolve().parent / 'art'

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(ART), **k)
    def end_headers(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Private-Network', 'true')
        self.send_header('Access-Control-Allow-Methods', 'GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def do_OPTIONS(self):
        self.send_response(204); self.end_headers()

http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8150), H).serve_forever()
