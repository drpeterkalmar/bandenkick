# Kleiner Dateiserver für Fotorunden: liefert das Repo ohne Zwischenspeicher aus (viele parallele Modul-Abrufe).
# Aufruf: python3 tools/serve.py <port> [ordner]
import sys, os, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
class H(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.mjs': 'text/javascript'}
    def log_message(self, *a): pass
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store'); super().end_headers()
class S(ThreadingHTTPServer):
    request_queue_size = 128; daemon_threads = True
root = os.path.abspath(sys.argv[2]) if len(sys.argv) > 2 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S(('127.0.0.1', int(sys.argv[1])), functools.partial(H, directory=root)).serve_forever()
