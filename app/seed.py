from sqlmodel import Session,select
from app.database.db import init_db,engine
from app.database.models import Category,Supplier,Item,Movement
from app.services.stock import audit

def seed(target=engine):
    init_db(target)
    with Session(target) as s:
        if s.exec(select(Item)).first():return
        categories=[Category(name=n) for n in ("Футболки","Брюки","Платья","Куртки")]
        suppliers=[Supplier(name=n,email=f"store{i}@example.com",city="Кызылорда",phone="+7701000000"+str(i)) for i,n in enumerate(("Style Supply","Fashion Line","Urban Textile"),1)]
        s.add_all(categories+suppliers);s.flush()
        items=[Item(sku=f"CL-DEMO{i:03}",name=f"{['Футболка','Брюки','Платье','Куртка'][i%4]} {i+1}",price=4500+i*700,quantity=5+i,min_stock=8,category_id=categories[i%4].id,supplier_id=suppliers[i%3].id,size=["S","M","L"][i%3],color=["Белый","Чёрный","Синий"][i%3]) for i in range(36)]
        s.add_all(items);s.flush()
        s.add_all([Movement(item_id=items[i].id,kind="receipt",quantity=items[i].quantity,note="Начальный остаток") for i in range(3)])
        audit(s,"database.seed");s.commit()
if __name__=="__main__":
    seed();print("Seed ready: existing records are never replaced")
