"""Standalone, read-only SQLite viewer. No web server required."""
import sqlite3
from pathlib import Path
import tkinter as tk
from tkinter import ttk,messagebox

DATABASE=Path(__file__).resolve().parent.parent/".garderob-data"/"relational.sqlite3"

def read_table(name):
    with sqlite3.connect(DATABASE.as_uri()+"?mode=ro",uri=True) as db:
        names=[r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")]
        if name not in names:raise ValueError("Unknown table")
        cursor=db.execute('SELECT * FROM "'+name.replace('"','""')+'" LIMIT 1000')
        columns=[c[0] for c in cursor.description]
        return columns,cursor.fetchall()

def main():
    root=tk.Tk();root.title("Гардероб — SQLite база");root.geometry("1120x650")
    root.configure(bg="#f5f7f2")
    frame=ttk.Frame(root,padding=20);frame.pack(fill="both",expand=True)
    ttk.Label(frame,text="Гардероб · SQLite",font=("Segoe UI",20,"bold")).pack(anchor="w")
    ttk.Label(frame,text=str(DATABASE),font=("Segoe UI",10)).pack(anchor="w",pady=(4,18))
    if not DATABASE.exists():
        messagebox.showerror("База не найдена","Сначала выполните: .venv/Scripts/python.exe -m app.seed");root.destroy();return
    with sqlite3.connect(DATABASE.as_uri()+"?mode=ro",uri=True) as db:
        names=[r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")]
    labels={"item":"Товары","category":"Категории","supplier":"Поставщики","movement":"Движение товара","auditevent":"Журнал событий","importsource":"История импорта"}
    options={f"{labels.get(n,n)} — {n}":n for n in names}
    toolbar=ttk.Frame(frame);toolbar.pack(fill="x",pady=(0,12))
    ttk.Label(toolbar,text="Таблица:").pack(side="left",padx=(0,10))
    choice=ttk.Combobox(toolbar,state="readonly",values=list(options),width=34);choice.pack(side="left")
    table_frame=ttk.Frame(frame);table_frame.pack(fill="both",expand=True)
    table=ttk.Treeview(table_frame,show="headings")
    sy=ttk.Scrollbar(table_frame,orient="vertical",command=table.yview);sx=ttk.Scrollbar(table_frame,orient="horizontal",command=table.xview)
    table.configure(yscrollcommand=sy.set,xscrollcommand=sx.set)
    table.grid(row=0,column=0,sticky="nsew");sy.grid(row=0,column=1,sticky="ns");sx.grid(row=1,column=0,sticky="ew")
    table_frame.rowconfigure(0,weight=1);table_frame.columnconfigure(0,weight=1)
    status=ttk.Label(frame,text="");status.pack(anchor="w",pady=(12,0))
    def refresh(*_):
        try:
            columns,rows=read_table(options[choice.get()])
            table.delete(*table.get_children());table["columns"]=columns
            for c in columns:table.heading(c,text=c);table.column(c,width=140,minwidth=70,stretch=False)
            for row in rows:table.insert("","end",values=["" if v is None else str(v) for v in row])
            status.config(text=f"Показано записей: {len(rows)} · Только просмотр · Не более 1 000 строк")
        except (sqlite3.Error,ValueError) as e:messagebox.showerror("Ошибка чтения",str(e))
    ttk.Button(toolbar,text="Обновить",command=refresh).pack(side="left",padx=12)
    choice.bind("<<ComboboxSelected>>",refresh)
    if options:
        choice.set(next((label for label,n in options.items() if n=="item"),next(iter(options))));refresh()
    root.mainloop()
if __name__=="__main__":main()
