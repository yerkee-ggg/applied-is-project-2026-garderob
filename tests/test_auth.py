import hashlib,time
from sqlmodel import Session,select
from test_api import anonymous_client
from app.database.models import Account,AccessSession
from app.auth import password_hash,verify

def register(c):
    r=c.post("/auth/register",json={"username":"Owner","password":"StrongPassword123!"})
    assert r.status_code==201,r.text
    return r.json()["access_token"]

def test_protected_routes_require_login(anonymous_client):
    c=anonymous_client
    for path in ("/items","/categories","/suppliers","/summary","/movements","/events"):
        assert c.get(path).status_code==401
    assert c.get("/health").status_code==200

def test_registration_login_logout(anonymous_client):
    c=anonymous_client
    assert c.get("/auth/status").json()=={"setup_required":True}
    token=register(c)
    assert c.get("/auth/status").json()=={"setup_required":False}
    c.headers["Authorization"]="Bearer "+token
    assert c.get("/auth/me").json()=={"username":"owner"}
    assert c.get("/items").status_code==200
    assert c.post("/auth/logout").status_code==204
    assert c.get("/items").status_code==401
    c.headers.clear()
    assert c.post("/auth/login",json={"username":"OWNER","password":"StrongPassword123!"}).status_code==200

def test_cannot_register_second_owner(anonymous_client):
    c=anonymous_client;register(c)
    assert c.post("/auth/register",json={"username":"another","password":"StrongPassword123!"}).status_code==409

def test_wrong_password_and_lockout(anonymous_client):
    c=anonymous_client;register(c)
    for _ in range(5):assert c.post("/auth/login",json={"username":"owner","password":"WrongPassword123"}).status_code==401
    assert c.post("/auth/login",json={"username":"owner","password":"StrongPassword123!"}).status_code==429

def test_invalid_token(anonymous_client):
    c=anonymous_client;register(c);c.headers["Authorization"]="Bearer invalid"
    assert c.get("/items").status_code==401

def test_hashes_salted():
    a=password_hash("StrongPassword123!");b=password_hash("StrongPassword123!")
    assert a!=b and "StrongPassword123!" not in a
    assert verify("StrongPassword123!",a) and not verify("WrongPassword123",a)

def test_password_rules(anonymous_client):
    c=anonymous_client
    assert c.post("/auth/register",json={"username":"owner","password":"short"}).status_code==422
    assert c.post("/auth/register",json={"username":"x","password":"StrongPassword123!"}).status_code==422

def test_expired_session_and_storage_hashes(anonymous_client):
    from contextlib import contextmanager
    from app.database.db import get_session
    c=anonymous_client;token=register(c)
    with contextmanager(c.app.dependency_overrides[get_session])() as db:
        owner=db.get(Account,1)
        assert owner.password_hash.startswith("pbkdf2_sha256$")
        assert "StrongPassword123!" not in owner.password_hash
        login=db.exec(select(AccessSession)).one()
        assert login.token_hash==hashlib.sha256(token.encode()).hexdigest()
        assert token!=login.token_hash
        login.expires_at=0;db.add(login);db.commit()
    c.headers["Authorization"]="Bearer "+token
    assert c.get("/items").status_code==401
