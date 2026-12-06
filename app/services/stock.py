from fastapi import HTTPException
from sqlalchemy import update
from sqlmodel import Session
from app.database.models import Item, Category, Supplier, Movement, AuditEvent

def require_item(session, item_id):
    item=session.get(Item,item_id)
    if not item: raise HTTPException(404,"Товар не найден")
    return item

def check_links(session, data):
    for key,model in (("category_id",Category),("supplier_id",Supplier)):
        if not session.get(model,data[key]):raise HTTPException(422,f"Не существует {key}")

def audit(session, kind, entity_id=None):
    session.add(AuditEvent(kind=kind,entity_id=entity_id))

def apply_movement(session: Session, command):
    require_item(session,command.item_id)
    delta=command.quantity if command.kind=="receipt" else -command.quantity
    changed=session.exec(update(Item).where(Item.id==command.item_id,Item.quantity+delta>=0,Item.quantity+delta<=100000).values(quantity=Item.quantity+delta).execution_options(synchronize_session=False))
    if changed.rowcount!=1:
        session.rollback()
        raise HTTPException(409,"Недостаточный или недопустимый остаток")
    movement=Movement(**command.model_dump())
    session.add(movement)
    audit(session,"movement."+command.kind,command.item_id)
    session.commit()
    session.refresh(movement)
    return movement
