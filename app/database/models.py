from typing import Optional
from datetime import datetime, timezone
from sqlmodel import SQLModel, Field, Relationship
from sqlalchemy import CheckConstraint, Column, String

class Category(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str = Field(sa_column=Column(String(80), unique=True, nullable=False))
    items: list["Item"] = Relationship(back_populates="category")

class Supplier(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    name: str
    email: str = Field(sa_column=Column(String(200), unique=True, nullable=False))
    phone: str = ""
    city: str = ""
    items: list["Item"] = Relationship(back_populates="supplier")

class Item(SQLModel, table=True):
    __table_args__ = (
        CheckConstraint("price > 0 AND price <= 10000000"),
        CheckConstraint("quantity >= 0 AND quantity <= 100000"),
        CheckConstraint("min_stock >= 0 AND min_stock <= 100000"),
    )
    id: Optional[int] = Field(default=None, primary_key=True)
    sku: str = Field(sa_column=Column(String(32), unique=True, nullable=False))
    name: str = Field(index=True)
    price: float
    quantity: int = 0
    min_stock: int = 0
    category_id: int = Field(foreign_key="category.id", index=True)
    supplier_id: int = Field(foreign_key="supplier.id", index=True)
    size: str = "M"
    color: str = "Белый"
    location: str = "A-1"
    description: str = ""
    active: bool = True
    category: Optional[Category] = Relationship(back_populates="items")
    supplier: Optional[Supplier] = Relationship(back_populates="items")
    movements: list["Movement"] = Relationship(back_populates="item")

class Movement(SQLModel, table=True):
    __table_args__ = (CheckConstraint("quantity > 0 AND quantity <= 100000"), CheckConstraint("kind IN ('receipt','issue')"))
    id: Optional[int] = Field(default=None, primary_key=True)
    item_id: int = Field(foreign_key="item.id", index=True)
    kind: str
    quantity: int
    note: str
    created_at: datetime = Field(default_factory=lambda:datetime.now(timezone.utc))
    item: Optional[Item] = Relationship(back_populates="movements")

class AuditEvent(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    kind: str
    entity_id: Optional[int] = None
    created_at: datetime = Field(default_factory=lambda:datetime.now(timezone.utc))

class ImportSource(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    fingerprint: str = Field(sa_column=Column(String(64), unique=True, nullable=False))
    imported_at: datetime = Field(default_factory=lambda:datetime.now(timezone.utc))

class Account(SQLModel, table=True):
    __table_args__ = (CheckConstraint("id = 1"),)
    id: int = Field(default=1, primary_key=True)
    username: str = Field(sa_column=Column(String(40),unique=True,nullable=False))
    password_hash: str
    failed_attempts: int = 0
    locked_until: int = 0

class AccessSession(SQLModel, table=True):
    id: Optional[int] = Field(default=None,primary_key=True)
    token_hash: str = Field(sa_column=Column(String(64),unique=True,nullable=False))
    account_id: int = Field(foreign_key="account.id")
    expires_at: int

class CatalogPreference(SQLModel, table=True):
    account_id: int = Field(primary_key=True,foreign_key="account.id")
    data_json: str
