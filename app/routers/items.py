from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Query, Response
from sqlalchemy import func
from sqlmodel import Session, select
from app.database.db import get_session
from app.database.models import Item,Category,Supplier,Movement,AuditEvent
from app.schemas import ItemCreate,ItemUpdate,CategoryCreate,SupplierCreate,MovementCreate
from app.services.stock import require_item,check_links,audit,apply_movement

router=APIRouter()
@router.get("/items",response_model=list[Item])
def items(search: str="", min_price: float | None=Query(None,ge=0), max_price: float | None=Query(None,ge=0), category_id: int | None=None, stock:Literal["all","in","out","low"]="all", sort_by:Literal["id","name","sku","price","quantity"]="id", direction:Literal["asc","desc"]="asc", offset:int=Query(0,ge=0),limit:int=Query(100,ge=1,le=1000),session:Session=Depends(get_session)):
    if min_price is not None and max_price is not None and min_price>max_price:raise HTTPException(422,"Неверный диапазон цен")
    query=select(Item)
    if search:query=query.where(Item.name.contains(search,autoescape=True)|Item.sku.contains(search,autoescape=True))
    if min_price is not None:query=query.where(Item.price>=min_price)
    if max_price is not None:query=query.where(Item.price<=max_price)
    if category_id is not None:query=query.where(Item.category_id==category_id)
    if stock=="in":query=query.where(Item.quantity>0)
    elif stock=="out":query=query.where(Item.quantity==0)
    elif stock=="low":query=query.where(Item.quantity<=Item.min_stock)
    column={"id":Item.id,"name":Item.name,"sku":Item.sku,"price":Item.price,"quantity":Item.quantity}[sort_by]
    order=column.desc() if direction=="desc" else column.asc()
    return session.exec(query.order_by(order,Item.id).offset(offset).limit(limit)).all()

@router.post("/items",response_model=Item,status_code=201)
def create_item(command:ItemCreate,session:Session=Depends(get_session)):
    data=command.model_dump();check_links(session,data)
    item=Item(**data);session.add(item);session.flush();audit(session,"item.create",item.id);session.commit();session.refresh(item);return item

@router.get("/items/{item_id}",response_model=Item)
def detail(item_id:int,session:Session=Depends(get_session)):return require_item(session,item_id)

@router.patch("/items/{item_id}",response_model=Item)
def patch_item(item_id:int,command:ItemUpdate,session:Session=Depends(get_session)):
    item=require_item(session,item_id);patch=command.model_dump(exclude_unset=True)
    if any(v is None for v in patch.values()):raise HTTPException(422,"Поля не могут быть null")
    merged=ItemCreate(**{k:v for k,v in {**item.model_dump(),**patch}.items() if k!="id"}).model_dump()
    check_links(session,merged);item.sqlmodel_update(merged);session.add(item);audit(session,"item.update",item.id);session.commit();session.refresh(item);return item

@router.delete("/items/{item_id}",status_code=204)
def delete_item(item_id:int,session:Session=Depends(get_session)):
    item=require_item(session,item_id)
    if session.exec(select(Movement).where(Movement.item_id==item_id)).first():raise HTTPException(409,"У товара есть история движений; отключите его вместо удаления")
    session.delete(item);audit(session,"item.delete",item_id);session.commit();return Response(status_code=204)

@router.get("/categories",response_model=list[Category])
def categories(session:Session=Depends(get_session)):return session.exec(select(Category).order_by(Category.id)).all()
@router.post("/categories",response_model=Category,status_code=201)
def create_category(data:CategoryCreate,session:Session=Depends(get_session)):
    obj=Category(**data.model_dump());session.add(obj);session.commit();session.refresh(obj);return obj
@router.get("/suppliers",response_model=list[Supplier])
def suppliers(session:Session=Depends(get_session)):return session.exec(select(Supplier).order_by(Supplier.id)).all()
@router.post("/suppliers",response_model=Supplier,status_code=201)
def create_supplier(data:SupplierCreate,session:Session=Depends(get_session)):
    obj=Supplier(**data.model_dump());session.add(obj);session.commit();session.refresh(obj);return obj
@router.get("/movements",response_model=list[Movement])
def movements(session:Session=Depends(get_session)):return session.exec(select(Movement).order_by(Movement.id.desc()).limit(1000)).all()
@router.post("/movements",response_model=Movement,status_code=201)
def movement(data:MovementCreate,session:Session=Depends(get_session)):return apply_movement(session,data)
@router.get("/events",response_model=list[AuditEvent])
def events(session:Session=Depends(get_session)):return session.exec(select(AuditEvent).order_by(AuditEvent.id.desc()).limit(100)).all()
@router.get("/summary")
def summary(session:Session=Depends(get_session)):
    return {"positions":session.exec(select(func.count(Item.id))).one(),"units":session.exec(select(func.coalesce(func.sum(Item.quantity),0))).one(),"value":session.exec(select(func.coalesce(func.sum(Item.quantity*Item.price),0))).one(),"low_stock":session.exec(select(func.count(Item.id)).where(Item.quantity<=Item.min_stock)).one()}
