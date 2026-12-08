"""SQLite storage for the application's version 2 snapshots."""
import json
import sqlite3
from contextlib import closing
from pathlib import Path
from http.server import SimpleHTTPRequestHandler
from legacy_auth import initialize_auth, authenticated, auth_get, auth_post

LIMIT = 20 * 1024 * 1024

class StockHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def reply(self, status, value, cookie=None):
        data = json.dumps(value, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        if cookie: self.send_header('Set-Cookie', cookie)
        self.end_headers()
        self.wfile.write(data)

    def database(self):
        return sqlite3.connect(self.server.database_path)

    def do_GET(self):
        if self.path in ('/api/auth/status', '/api/auth/me'):
            return auth_get(self)
        if self.path.split('?', 1)[0] in ('/', '/index.html'):
            html = (Path(self.directory) / 'index.html').read_bytes()
            html = html.replace(b'<head>', b'<head><meta name="stock-storage" content="sqlite">', 1)
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(html)))
            self.end_headers()
            self.wfile.write(html)
            return
        if self.path != '/api/stock':
            return super().do_GET()
        if not authenticated(self):
            return self.reply(401, {'error': 'Войдите в аккаунт'})
        try:
            with closing(self.database()) as db:
                row = db.execute('SELECT revision, data FROM stock WHERE id=1').fetchone()
            self.reply(200, {'revision': row[0], 'data': json.loads(row[1])} if row else {'revision': 0, 'data': None})
        except (sqlite3.Error, ValueError):
            self.reply(500, {'error': 'Database read failed'})

    def do_PUT(self):
        if self.path != '/api/stock':
            return self.reply(404, {'error': 'Unknown endpoint'})
        if not authenticated(self):
            return self.reply(401, {'error': 'Войдите в аккаунт'})
        if self.headers.get_content_type() != 'application/json' or self.headers.get('Origin') not in (None, 'http://'+self.headers.get('Host', '')):
            return self.reply(403, {'error': 'Local JSON requests only'})
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= LIMIT:
                return self.reply(413, {'error': 'Invalid request size'})
            request = json.loads(self.rfile.read(size))
            revision, data = request['revision'], request['data']
            if type(revision) is not int or revision < 0 or data['version'] != 2:
                raise ValueError()
            if not all(isinstance(data[k], list) for k in ('products','suppliers','movements','nav','customSections')) or not all(isinstance(data[k], dict) for k in ('settings','dictionaries')):
                raise ValueError()
            payload = json.dumps(data, ensure_ascii=False, allow_nan=False)
        except (TypeError, ValueError, KeyError, UnicodeError):
            return self.reply(400, {'error': 'Invalid snapshot'})
        try:
            with closing(self.database()) as db, db:
                db.execute('BEGIN IMMEDIATE')
                row = db.execute('SELECT revision FROM stock WHERE id=1').fetchone()
                current = row[0] if row else 0
                if current != revision:
                    return self.reply(409, {'error': 'Reload to get the latest saved data'})
                db.execute('INSERT INTO stock VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision, data=excluded.data', (current+1,payload))
            self.reply(200, {'revision': current+1})
        except sqlite3.Error:
            self.reply(500, {'error': 'Database write failed'})

    def do_POST(self):
        if self.path.startswith('/api/auth/'):
            return auth_post(self)
        self.reply(404, {'error': 'Unknown endpoint'})

def initialize(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(path)) as db, db:
        initialize_auth(db)
        db.execute('CREATE TABLE IF NOT EXISTS stock (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL CHECK(revision>0), data TEXT NOT NULL)')
