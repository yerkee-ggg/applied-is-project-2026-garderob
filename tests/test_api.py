import pytest
from fastapi.testclient import TestClient
from sqlmodel import SQLModel,Session
from sqlalchemy.pool import StaticPool
from app.main import app
from app.database.db import get_session,make_engine
from app.database.models import Category,Supplier,Item

@pytest.fixture
def anonymous_client():
    engine=make_engine("sqlite://")
    # Single connection across FastAPI worker threads for an isolated in-memory database.
    from sqlmodel import create_engine
    engine=create_engine("sqlite://",connect_args={"check_same_thread":False},poolclass=StaticPool)
    from sqlalchemy import event
    @event.listens_for(engine,"connect")
    def fk(c,_):c.execute("PRAGMA foreign_keys=ON")
    SQLModel.metadata.create_all(engine)
    with Session(engine) as session:
        session.add(Category(name="Футболки"));session.add(Supplier(name="Поставщик",email="test@example.com"));session.commit()
    def session_override():
        with Session(engine) as session:yield session
    app.dependency_overrides[get_session]=session_override
    with TestClient(app) as client:yield client
    app.dependency_overrides.clear();engine.dispose()

@pytest.fixture
def client(anonymous_client):
    response=anonymous_client.post("/auth/register",json={"username":"testowner","password":"TestPassword123!"})
    assert response.status_code==201
    anonymous_client.headers["Authorization"]="Bearer "+response.json()["access_token"]
    return anonymous_client

def payload(**changes):
    return dict(sku="CL-TEST01",name="Футболка тест",price=9900,quantity=10,min_stock=3,category_id=1,supplier_id=1,**changes)

def create(client,**changes):
    p=payload();p.update(changes)
    r=client.post("/items",json=p);assert r.status_code==201,r.text
    return r.json()

def test_get_items(client):
    r=client.get("/items");assert r.status_code==200 and r.json()==[]

def test_post_item_and_read(client):
    p=create(client);assert client.get(f'/items/{p["id"]}').json()["sku"]==p["sku"]

def test_duplicate_sku(client):
    create(client);assert client.post("/items",json=payload()).status_code==409

@pytest.mark.parametrize("field,value",[("price",0),("price",-3),("quantity",-1),("quantity",1.5),("sku","WRONG"),("category_id",999),("supplier_id",999),("name","X")])
def test_invalid_create(client,field,value):
    p=payload();p[field]=value;assert client.post("/items",json=p).status_code==422

def test_patch_only_price(client):
    p=create(client);r=client.patch(f'/items/{p["id"]}',json={"price":11000})
    assert r.status_code==200 and r.json()["quantity"]==10 and r.json()["name"]==p["name"] and r.json()["price"]==11000

def test_null_patch(client):
    p=create(client);assert client.patch(f'/items/{p["id"]}',json={"price":None}).status_code==422

def test_delete_then_patch_404(client):
    p=create(client);assert client.delete(f'/items/{p["id"]}').status_code==204
    assert client.patch(f'/items/{p["id"]}',json={"price":20}).status_code==404

def test_search_and_price(client):
    create(client);create(client,sku="CL-OTHER01",name="Брюки",price=25000)
    assert len(client.get("/items",params={"search":"Футболка","max_price":10000}).json())==1
    assert client.get("/items",params={"search":"' OR 1=1 --"}).json()==[]
    assert client.get("/items",params={"search":"%"}).json()==[]

def test_bad_price_range(client):
    assert client.get("/items?min_price=100&max_price=10").status_code==422

def test_movement_transaction(client):
    p=create(client)
    r=client.post("/movements",json=dict(item_id=p["id"],kind="issue",quantity=3,note="Продажа"))
    assert r.status_code==201
    assert client.get(f'/items/{p["id"]}').json()["quantity"]==7
    assert len(client.get("/movements").json())==1
    assert client.get("/events").json()[0]["kind"]=="movement.issue"

def test_rejected_movement_atomic(client):
    p=create(client);r=client.post("/movements",json=dict(item_id=p["id"],kind="issue",quantity=11,note="Продажа"))
    assert r.status_code==409
    assert client.get(f'/items/{p["id"]}').json()["quantity"]==10
    assert client.get("/movements").json()==[]

def test_delete_with_history_guard(client):
    p=create(client);client.post("/movements",json=dict(item_id=p["id"],kind="receipt",quantity=1,note="Поставка"))
    assert client.delete(f'/items/{p["id"]}').status_code==409

def test_category_supplier_and_summary(client):
    assert client.post("/categories",json={"name":"Куртки"}).status_code==201
    assert client.post("/suppliers",json={"name":"Новый поставщик","email":"new@example.com"}).status_code==201
    create(client);assert client.get("/summary").json()==dict(positions=1,units=10,value=99000,low_stock=0)

def test_seed_idempotent(tmp_path):
    from app.seed import seed
    from sqlmodel import select
    engine=make_engine(f"sqlite:///{tmp_path/'seed.sqlite3'}");seed(engine);seed(engine)
    with Session(engine) as s:assert len(s.exec(select(Item)).all())==36
    engine.dispose()

def test_migration_idempotent(tmp_path):
    from app.migrate_legacy import import_snapshot
    from app.database.db import init_db
    from sqlmodel import select
    engine=make_engine(f"sqlite:///{tmp_path/'migration.sqlite3'}");init_db(engine)
    data=dict(version=2,products=[dict(id=9,sku="CL-OLD001",name="Старая футболка",price=9000,quantity=8,minStock=2,category="Футболки",supplierId=2,size="M",color="Белый",location="A-1",description="",active=True)],suppliers=[dict(id=2,name="Поставщик",email="old@example.com",phone="",city="")],movements=[])
    with Session(engine) as s:
        assert import_snapshot(data,s,"same-source")==1
        assert import_snapshot(data,s,"same-source")==0
        assert len(s.exec(select(Item)).all())==1
    engine.dispose()
