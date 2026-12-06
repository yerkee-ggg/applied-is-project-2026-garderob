"""Read-only inspection helper for VS Code's terminal."""
from sqlalchemy import inspect,text
from app.database.db import engine
with engine.connect() as connection:
    for table in inspect(engine).get_table_names():
        rows=connection.execute(text('SELECT COUNT(*) FROM "'+table+'"')).scalar_one()
        print(f"{table}: {rows} records")
        for fk in inspect(engine).get_foreign_keys(table):
            print("  FK",fk["constrained_columns"],"->",fk["referred_table"],fk["referred_columns"])
