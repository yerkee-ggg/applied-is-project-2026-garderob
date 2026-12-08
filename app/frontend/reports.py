"""Escaped print documents and spreadsheet-safe CSV for a selected catalog page."""
import csv,io
from html import escape
from datetime import datetime

def catalog_rows(items,categories,suppliers):
    return [{"Артикул":p["sku"],"Название":p["name"],"Категория":categories.get(p["category_id"],"—"),"Поставщик":suppliers.get(p["supplier_id"],"—"),"Размер":p["size"],"Цвет":p["color"],"Цена, ₸":p["price"],"Остаток":p["quantity"],"Минимум":p["min_stock"],"Активен":"Да" if p["active"] else "Нет"} for p in items]

def csv_report(rows):
    if not rows:return b""
    output=io.StringIO(newline="")
    writer=csv.DictWriter(output,fieldnames=list(rows[0]),delimiter=";");writer.writeheader()
    for row in rows:
        writer.writerow({k:("'"+v if isinstance(v,str) and v.startswith(("=","+","-","@","\t","\r")) else v) for k,v in row.items()})
    return output.getvalue().encode("utf-8-sig")

def print_report(rows,description):
    fields=list(rows[0]) if rows else ["Название"]
    header="".join("<th>"+escape(k)+"</th>" for k in fields)
    body="".join("<tr>"+"".join("<td>"+escape(str(row[k]))+"</td>" for k in fields)+"</tr>" for row in rows)
    return """<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Гардероб — каталог</title>
<style>body{font:12px Arial;color:#222;margin:20px}h1{font-size:22px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:7px;text-align:left}th{background:#edf1e8}button{background:#365a45;color:white;border:0;padding:12px 24px;border-radius:8px;cursor:pointer}thead{display:table-header-group}tr{break-inside:avoid}@page{size:A4 landscape;margin:12mm}@media print{.controls{display:none}body{margin:0}th{background:#eee}}</style></head><body>
<div class="controls"><button onclick="window.print()">Печать</button><p>Откроется окно печати. Можно выбрать принтер или «Сохранить как PDF».</p></div>
<h1>Гардероб · каталог одежды</h1><p>"""+escape(description)+" · Записей: "+str(len(rows))+" · "+datetime.now().strftime("%d.%m.%Y %H:%M")+"""</p><table><thead><tr>"""+header+"</tr></thead><tbody>"+body+"</tbody></table></body></html>"
