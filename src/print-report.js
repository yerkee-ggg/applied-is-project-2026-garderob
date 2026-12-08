import {esc, money, selectProducts} from './utils.js';

export function buildStockReport(store, filters) {
  const rows = filters ? selectProducts(store.products, filters) : store.products;
  const units = rows.reduce((sum, p) => sum + Number(p.quantity), 0);
  const value = rows.reduce((sum, p) => sum + p.quantity * p.price, 0);
  const scope = filters ? 'Все товары по текущим фильтрам и сортировке, включая остальные страницы.' : 'Все товары склада.';
  const conditions = filters ? `Поиск: ${filters.query||'все'}; категория: ${filters.category||'все'}; размер: ${filters.size||'все'}; остаток: ${{low:'мало или нет',zero:'нет в наличии'}[filters.stock]||'все'}; сортировка: ${{name:'название',price:'цена',quantity:'остаток'}[filters.sort]||'название'}, ${filters.direction==='desc'?'по убыванию':'по возрастанию'}.` : '';
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>Отчёт по складу</title><style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font: 11pt 'Times New Roman', serif; color: #000; }
    h1 { font-size: 20pt; margin: 0 0 10px; } p { margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 10pt; }
    th, td { border: 1px solid #555; padding: 6px; text-align: left; overflow-wrap: anywhere; }
    thead { display: table-header-group; } tr { break-inside: avoid; }
  </style></head><body><h1>${esc(store.settings.shop)} — отчёт по складу</h1>
  <p>Дата: ${esc(new Date().toLocaleString('ru-RU'))} · Подготовил(а): ${esc(store.settings.operator)}</p>
  <p>${scope}</p>${filters ? `<p>${esc(conditions)}</p>` : ''}
  <p>Позиций: ${rows.length} · Единиц: ${units} · Стоимость запаса: ${esc(money(value))}</p>
  <table><thead><tr>${['№','Артикул','Товар','Категория','Размер','Цвет','Ячейка','Цена','Остаток','Сумма'].map(h=>`<th>${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.length ? rows.map((p,i)=>`<tr>${[i+1,p.sku,p.name,p.category,p.size,p.color,p.location,money(p.price),p.quantity,money(p.price*p.quantity)].map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('') : '<tr><td colspan="10">Товары не найдены</td></tr>'}</tbody></table></body></html>`;
}

export function printStockReport(store, filters) {
  document.querySelector('#stock-print-frame')?.remove();
  const frame = document.createElement('iframe');
  frame.id = 'stock-print-frame';
  frame.title = 'Отчёт для печати';
  frame.style.cssText = 'position:fixed;width:1px;height:1px;left:-10000px;border:0';
  frame.onload = () => { frame.contentWindow.focus(); frame.contentWindow.print(); };
  frame.srcdoc = buildStockReport(store, filters);
  document.body.append(frame);
}
