"""Single-owner authentication with salted PBKDF2 hashes and revocable sessions."""
import hashlib,hmac,secrets,time
from fastapi import APIRouter,Depends,HTTPException
from fastapi.security import HTTPBearer,HTTPAuthorizationCredentials
from pydantic import BaseModel,Field
from sqlmodel import Session,select,delete
from app.database.db import get_session
from app.database.models import Account,AccessSession

router=APIRouter(prefix="/auth",tags=["Авторизация"])
bearer=HTTPBearer(auto_error=False)
ITERATIONS=600_000
class Credentials(BaseModel):
    username: str = Field(pattern=r"^[a-zA-Z0-9_.-]{3,40}$")
    password: str = Field(min_length=8,max_length=128)

def password_hash(password,salt=None):
    salt=salt or secrets.token_hex(16)
    digest=hashlib.pbkdf2_hmac("sha256",password.encode(),bytes.fromhex(salt),ITERATIONS).hex()
    return f"pbkdf2_sha256${ITERATIONS}${salt}${digest}"

def verify(password,encoded):
    _,iterations,salt,digest=encoded.split("$")
    actual=hashlib.pbkdf2_hmac("sha256",password.encode(),bytes.fromhex(salt),int(iterations)).hex()
    return hmac.compare_digest(actual,digest)

def issue_session(session,account):
    token=secrets.token_urlsafe(32)
    now=int(time.time())
    session.exec(delete(AccessSession).where(AccessSession.expires_at<=now))
    session.add(AccessSession(token_hash=hashlib.sha256(token.encode()).hexdigest(),account_id=account.id,expires_at=now+8*3600))
    session.commit()
    return {"access_token":token,"token_type":"bearer","username":account.username,"expires_in":8*3600}

def current_user(credentials:HTTPAuthorizationCredentials=Depends(bearer),session:Session=Depends(get_session)):
    if not credentials:raise HTTPException(401,"Войдите в аккаунт",headers={"WWW-Authenticate":"Bearer"})
    digest=hashlib.sha256(credentials.credentials.encode()).hexdigest()
    login=session.exec(select(AccessSession).where(AccessSession.token_hash==digest,AccessSession.expires_at>int(time.time()))).first()
    if not login:raise HTTPException(401,"Сессия истекла. Войдите снова",headers={"WWW-Authenticate":"Bearer"})
    account=session.get(Account,login.account_id)
    if not account:raise HTTPException(401,"Аккаунт не найден")
    return account

@router.get("/status")
def status(session:Session=Depends(get_session)):
    return {"setup_required":session.get(Account,1) is None}

@router.post("/register",status_code=201)
def register(data:Credentials,session:Session=Depends(get_session)):
    if session.get(Account,1):raise HTTPException(409,"Аккаунт владельца уже создан. Используйте вход.")
    owner=Account(id=1,username=data.username.lower(),password_hash=password_hash(data.password))
    session.add(owner);session.flush()
    return issue_session(session,owner)

@router.post("/login")
def login(data:Credentials,session:Session=Depends(get_session)):
    owner=session.get(Account,1);now=int(time.time())
    if owner and owner.locked_until>now:raise HTTPException(429,"Слишком много попыток. Повторите вход через 5 минут.")
    if not owner:
        password_hash(data.password,salt="0"*32)
        raise HTTPException(401,"Неверный логин или пароль")
    valid=verify(data.password,owner.password_hash)
    if not valid or owner.username!=data.username.lower():
        owner.failed_attempts+=1
        if owner.failed_attempts>=5:
            owner.locked_until=now+300;owner.failed_attempts=0
        session.add(owner);session.commit()
        raise HTTPException(401,"Неверный логин или пароль")
    owner.failed_attempts=0;owner.locked_until=0;session.add(owner)
    return issue_session(session,owner)

@router.get("/me")
def me(owner:Account=Depends(current_user)):return {"username":owner.username}

@router.post("/logout",status_code=204)
def logout(owner:Account=Depends(current_user),credentials:HTTPAuthorizationCredentials=Depends(bearer),session:Session=Depends(get_session)):
    session.exec(delete(AccessSession).where(AccessSession.token_hash==hashlib.sha256(credentials.credentials.encode()).hexdigest()))
    session.commit()
