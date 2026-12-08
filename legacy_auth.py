"""Cookie sessions for the original warehouse UI; credentials stay in SQLite."""
import hashlib
import hmac
import json
import re
import secrets
import time
from http.cookies import SimpleCookie, CookieError
from contextlib import closing

COOKIE = 'garderob_session'

def initialize_auth(db):
    db.execute('CREATE TABLE IF NOT EXISTS ui_owner (id INTEGER PRIMARY KEY CHECK(id=1), username TEXT NOT NULL, salt TEXT NOT NULL, digest TEXT NOT NULL, failures INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0)')
    db.execute('CREATE TABLE IF NOT EXISTS ui_session (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL)')

def token_digest(handler):
    cookie = SimpleCookie()
    try:
        cookie.load(handler.headers.get('Cookie', ''))
        token = cookie[COOKIE].value
    except (KeyError, ValueError, CookieError):
        return ''
    return hashlib.sha256(token.encode()).hexdigest()

def authenticated(handler):
    with closing(handler.database()) as db:
        return db.execute('SELECT 1 FROM ui_session WHERE digest=? AND expires>?', (token_digest(handler), int(time.time()))).fetchone() is not None

def auth_get(handler):
    with closing(handler.database()) as db:
        owner = db.execute('SELECT username FROM ui_owner WHERE id=1').fetchone()
    if handler.path == '/api/auth/status':
        handler.reply(200, {'setup_required': owner is None})
    elif authenticated(handler):
        handler.reply(200, {'username': owner[0]})
    else:
        handler.reply(401, {'error': 'Войдите в аккаунт'})

def auth_post(handler):
    if handler.headers.get('Origin') not in (None, 'http://' + handler.headers.get('Host', '')) or handler.headers.get_content_type() != 'application/json':
        return handler.reply(403, {'error': 'Запрос отклонён'})
    try:
        size = int(handler.headers.get('Content-Length', '0'))
        if not 0 < size <= 4096: raise ValueError()
        data = json.loads(handler.rfile.read(size))
        if not isinstance(data, dict): raise ValueError()
    except (ValueError, UnicodeError):
        return handler.reply(400, {'error': 'Некорректный запрос'})
    with closing(handler.database()) as db, db:
        if handler.path == '/api/auth/logout':
            db.execute('DELETE FROM ui_session WHERE digest=?', (token_digest(handler),))
            return handler.reply(200, {'ok': True}, f'{COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0')
        if handler.path not in ('/api/auth/register', '/api/auth/login'):
            return handler.reply(404, {'error': 'Не найдено'})
        username, password = data.get('username', ''), data.get('password', '')
        if not isinstance(username,str) or not re.fullmatch(r'[a-zA-Z0-9_.-]{3,40}',username) or not isinstance(password,str) or not 8 <= len(password) <= 128:
            return handler.reply(400, {'error': 'Логин: 3–40 латинских букв, цифр, точки, дефиса или _. Пароль: 8–128 символов.'})
        db.execute('BEGIN IMMEDIATE')
        owner = db.execute('SELECT username,salt,digest,failures,locked_until FROM ui_owner WHERE id=1').fetchone()
        now = int(time.time())
        if handler.path.endswith('/register'):
            if owner: return handler.reply(409, {'error': 'Аккаунт уже создан. Выполните вход.'})
            salt = secrets.token_hex(16)
            digest = hashlib.pbkdf2_hmac('sha256',password.encode(),bytes.fromhex(salt),600000).hex()
            db.execute('INSERT INTO ui_owner(id,username,salt,digest) VALUES(1,?,?,?)',(username.lower(),salt,digest))
        else:
            if owner and owner[4] > now:
                return handler.reply(429, {'error': 'Повторите попытку через 5 минут.'})
            salt = owner[1] if owner else '0'*32
            digest = hashlib.pbkdf2_hmac('sha256',password.encode(),bytes.fromhex(salt),600000).hex()
            if not owner or not hmac.compare_digest(digest,owner[2]) or username.lower()!=owner[0]:
                if owner:
                    failures=owner[3]+1
                    db.execute('UPDATE ui_owner SET failures=?,locked_until=? WHERE id=1',(0 if failures>=5 else failures,now+300 if failures>=5 else 0))
                return handler.reply(401, {'error': 'Неверный логин или пароль'})
            db.execute('UPDATE ui_owner SET failures=0,locked_until=0 WHERE id=1')
        token=secrets.token_urlsafe(32)
        db.execute('DELETE FROM ui_session WHERE expires<=?',(now,))
        db.execute('INSERT INTO ui_session VALUES(?,?)',(hashlib.sha256(token.encode()).hexdigest(),now+28800))
    handler.reply(200, {'username':username.lower()}, f'{COOKIE}={token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=28800')
