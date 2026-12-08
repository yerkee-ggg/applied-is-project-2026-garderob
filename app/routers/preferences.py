from fastapi import APIRouter,Depends,HTTPException
from sqlmodel import Session
from app.auth import current_user
from app.database.db import get_session
from app.database.models import CatalogPreference,Category,Account
from app.schemas import CatalogFilters

router=APIRouter(prefix="/preferences",tags=["Настройки"])

@router.get("/catalog",response_model=CatalogFilters)
def get_catalog(owner:Account=Depends(current_user),session:Session=Depends(get_session)):
    record=session.get(CatalogPreference,owner.id)
    return CatalogFilters.model_validate_json(record.data_json) if record else CatalogFilters()

@router.put("/catalog",response_model=CatalogFilters)
def save_catalog(data:CatalogFilters,owner:Account=Depends(current_user),session:Session=Depends(get_session)):
    if data.category_id is not None and not session.get(Category,data.category_id):raise HTTPException(422,"Категория не найдена")
    record=session.get(CatalogPreference,owner.id)
    if record:record.data_json=data.model_dump_json()
    else:record=CatalogPreference(account_id=owner.id,data_json=data.model_dump_json())
    session.add(record);session.commit()
    return data
