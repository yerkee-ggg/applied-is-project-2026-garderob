"""Import the old warehouse JSON snapshot into relational tables without modifying the source."""
import argparse,hashlib,json,sqlite3
from pathlib import Path
from sqlmodel import Session,select
from app.database.db import engine,init_db
from app.database.models import Category,Supplier,Item,Movement,ImportSource
from app.schemas import ItemCreate
from app.services.stock import audit

def import_snapshot(data,session, fingerprint):
    if session.exec(select(ImportSource).where(ImportSource.fingerprint==fingerprint)).first():return 0
    if session.exec(select(Item)).first():raise ValueError("Target already has items; import only into an empty database")
    if data.get("version")!=2:raise ValueError("Expected version 2")
    categories={}
    for p in data["products"]:
        name=p["category"]
        if name not in categories:
            obj=Category(name=name);session.add(obj);session.flush();categories[name]=obj.id
    supplier_ids={}
    for old in data["suppliers"]:
        obj=Supplier(**{k:old.get(k,"") for k in ("name","email","phone","city")})
        session.add(obj);session.flush();supplier_ids[old["id"]]=obj.id
    ids={}
    for old in data["products"]:
        values={k:old[k] for k in ("sku","name","price","quantity","size","color","location","description","active")}
        values.update(min_stock=old["minStock"],category_id=categories[old["category"]],supplier_id=supplier_ids[old["supplierId"]])
        validated=ItemCreate(**values)
        obj=Item(**validated.model_dump());session.add(obj);session.flush();ids[old["id"]]=obj.id
    for old in data["movements"]:
        if old["productId"] in ids:
            session.add(Movement(item_id=ids[old["productId"]],kind=old["type"],quantity=old["quantity"],note=old["note"]))
    session.add(ImportSource(fingerprint=fingerprint));audit(session,"legacy.import")
    session.commit()
    return len(ids)

def main():
    parser=argparse.ArgumentParser();parser.add_argument("source",type=Path);args=parser.parse_args()
    if args.source.suffix in (".sqlite3",".db"):
        with sqlite3.connect(f"file:{args.source.as_posix()}?mode=ro",uri=True) as db:
            row=db.execute("SELECT data FROM stock WHERE id=1").fetchone()
            if not row:raise SystemExit("Source snapshot is empty")
            raw=row[0].encode()
    else:raw=args.source.read_bytes()
    init_db()
    with Session(engine) as session:count=import_snapshot(json.loads(raw),session,hashlib.sha256(raw).hexdigest())
    print(f"Imported: {count} items; source untouched. Menu/settings remain in the legacy application.")
if __name__=="__main__":main()
