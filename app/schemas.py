from typing import Annotated
from pydantic import BaseModel, ConfigDict, Field

Name=Annotated[str,Field(min_length=2,max_length=100)]
Price=Annotated[float,Field(gt=0,le=10000000,allow_inf_nan=False)]
Quantity=Annotated[int,Field(strict=True,ge=0,le=100000)]
Sku=Annotated[str,Field(pattern=r"^CL-[A-Z0-9-]{3,16}$")]

class ItemCreate(BaseModel):
    model_config=ConfigDict(extra="forbid",str_strip_whitespace=True)
    sku: Sku
    name: Name
    price: Price
    quantity: Quantity = 0
    min_stock: Quantity = 0
    category_id: int = Field(gt=0)
    supplier_id: int = Field(gt=0)
    size: str = Field(default="M",min_length=1,max_length=40)
    color: str = Field(default="Белый",min_length=1,max_length=40)
    location: str = Field(default="A-1",pattern=r"^[A-C]-[1-9][0-9]?$")
    description: str = Field(default="",max_length=500)
    active: bool = True

class ItemUpdate(BaseModel):
    model_config=ConfigDict(extra="forbid",str_strip_whitespace=True)
    sku: Sku | None = None
    name: Name | None = None
    price: Price | None = None
    quantity: Quantity | None = None
    min_stock: Quantity | None = None
    category_id: int | None = Field(default=None,gt=0)
    supplier_id: int | None = Field(default=None,gt=0)
    size: str | None = Field(default=None,min_length=1,max_length=40)
    color: str | None = Field(default=None,min_length=1,max_length=40)
    location: str | None = Field(default=None,pattern=r"^[A-C]-[1-9][0-9]?$")
    description: str | None = Field(default=None,max_length=500)
    active: bool | None = None

class CategoryCreate(BaseModel):
    name: str = Field(min_length=2,max_length=80)

class SupplierCreate(BaseModel):
    name: Name
    email: str = Field(max_length=200,pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    phone: str = Field(default="",max_length=40)
    city: str = Field(default="",max_length=80)

class MovementCreate(BaseModel):
    item_id: int = Field(gt=0)
    kind: str = Field(pattern=r"^(receipt|issue)$")
    quantity: int = Field(strict=True,gt=0,le=100000)
    note: str = Field(min_length=3,max_length=200)
