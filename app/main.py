from contextlib import asynccontextmanager
from fastapi import FastAPI,Request,Depends
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError,OperationalError
from app.database.db import init_db
from app.routers.items import router
from app.auth import router as auth_router,current_user
from app.routers.preferences import router as preferences_router

@asynccontextmanager
async def lifespan(app):
    init_db()
    yield

app=FastAPI(title="Гардероб — склад магазина одежды",version="2.0.0",lifespan=lifespan)
app.include_router(auth_router)
app.include_router(preferences_router)
app.include_router(router,dependencies=[Depends(current_user)])

@app.exception_handler(IntegrityError)
async def integrity_error(request:Request,exc):
    return JSONResponse(status_code=409,content={"detail":"Запись нарушает уникальность или связь данных"})
@app.exception_handler(OperationalError)
async def storage_error(request:Request,exc):
    return JSONResponse(status_code=503,content={"detail":"База временно недоступна; повторите операцию"})
@app.get("/health")
def health():return {"status":"ok"}
