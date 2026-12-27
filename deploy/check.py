"""Integration test for an isolated CI runner with the web container running."""
from http.client import HTTPConnection
from http.server import BaseHTTPRequestHandler, HTTPServer
from threading import Thread


class Gateway(BaseHTTPRequestHandler):
    def do_GET(self):
        assert not self.headers.get("Cookie") and not self.headers.get("Authorization")
        if self.path == "/api/v1/public/matches?limit=1":
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"[]")
        elif self.path == "/ws/public/live":
            assert self.headers.get("Upgrade") == "websocket"
            assert self.headers.get("Sec-WebSocket-Key") == "test"
            self.send_response(101)
            self.send_header("Connection", "Upgrade")
            self.send_header("Upgrade", "websocket")
            self.end_headers()
        else:
            self.send_error(502)


def check(path, expected, method="GET", **headers):
    with_connection = HTTPConnection("127.0.0.1", 18085, timeout=5)
    try:
        with_connection.request(method, path, headers=headers)
        response = with_connection.getresponse()
        assert response.status == expected, (path, response.status)
        return response.read()
    finally:
        with_connection.close()


with HTTPServer(("127.0.0.1", 18084), Gateway) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    assert b'Gully Cricket' in check("/", 200)
    assert check("/api/v1/public/matches?limit=1", 200, Cookie="test", Authorization="test") == b"[]"
    check("/ws/public/live", 101, Connection="Upgrade", Upgrade="websocket", **{"Sec-WebSocket-Key": "test"})
    check("/api/v1/public/matches", 405, "POST")
    for route in ["/actuator/health", "/api/v1/users/me", "/ws/private", "/.env"]:
        check(route, 404)
    html = check("/web/", 200)
    assert b'src="./assets/' in html
    asset = html.split(b'src="./assets/')[1].split(b'"')[0].decode()
    assert check("/web/assets/" + asset, 200)
    assert b"./gc_logo.webp" in html
    assert check("/web/gc_logo.webp", 200)[8:12] == b"WEBP"
    assert check("/web/api/v1/public/matches?limit=1", 200) == b"[]"
    check("/web/ws/public/live", 101, Connection="Upgrade", Upgrade="websocket", **{"Sec-WebSocket-Key": "test"})
    check("/web/api/v1/users/me", 404)
    server.shutdown()
