import os
from pathlib import Path
from sqlalchemy import event
from sqlmodel import SQLModel, Session, create_engine

def make_engine(url):
    engine=create_engine(url, connect_args={"check_same_thread":False} if url.startswith("sqlite") else {}, echo=os.getenv("SQL_ECHO")=="1")
    if url.startswith("sqlite"):
        @event.listens_for(engine,"connect")
        def enable_foreign_keys(connection, _):
            connection.execute("PRAGMA foreign_keys=ON")
            connection.execute("PRAGMA busy_timeout=5000")
    return engine

default_path=Path(__file__).resolve().parents[3]/".garderob-data"/"relational.sqlite3"
database_url=os.getenv("DATABASE_URL")
if not database_url:
    default_path.parent.mkdir(parents=True,exist_ok=True)
engine=make_engine(database_url or f"sqlite:///{default_path.as_posix()}")

def init_db(target=None):
    from app.database import models
    SQLModel.metadata.create_all(target or engine)

def get_session():
    with Session(engine) as session:
        yield session
