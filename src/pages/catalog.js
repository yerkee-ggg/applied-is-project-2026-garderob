import {
  categories,
  sizes
} from '../data.js';
import {
  table,
  badge,
  button
} from '../components.js';
import {
  esc,
  money,
  selectProducts
} from '../utils.js';
export function catalog(s, f) {
  const {categories, sizes} = s.dictionaries;
  return `<div class="section-heading"><div><h2>Каталог одежды</h2><p>Управляйте ассортиментом и складскими ячейками</p></div><div class="row-actions">${button('Печать отчёта','print-report','secondary')}${button('＋ Добавить товар','go:create')}</div></div><section class="panel"><div class="filters"><label>Поиск<input type="search" id="search" placeholder="Название, артикул или цвет" value="${esc(f.query)}"></label>${filter('category','Категория',categories,f.category)}${filter('size','Размер',sizes,f.size)}${filter('stock','Остаток',[['low','Мало или нет'],['zero','Нет в наличии']],f.stock)}${filter('sort','Сортировка',[['name','По названию'],['price','По цене'],['quantity','По остатку']],f.sort)}${button(f.direction==='asc'?'↑ По возрастанию':'↓ По убыванию','direction','secondary')}${button('Сбросить','reset-filters','secondary')}</div><div id="catalog-results">${catalogRows(s,f)}</div></section>`;
}

function filter(id, label, opts, value) {
  return `<label>${label}<select id="${id}">${!['sort'].includes(id)?'<option value="">Все</option>':''}${opts.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${v===value?'selected':''}>${esc(t)}</option>`;}).join('')}</select></label>`;
}
export function catalogRows(s, f) {
  const rows = selectProducts(s.products, f),
    limit = 12,
    page = Math.max(1, Math.min(f.page, Math.ceil(rows.length / limit) || 1));
  f.page = page;
  return `<p class="muted">Найдено позиций: <strong id="result-count">${rows.length}</strong></p>${table(['Товар / артикул','Категория','Размер / цвет','Цена','Остаток','Статус','Действия'],rows.slice((page-1)*limit,page*limit).map(p=>[`<a href="#details/${p.id}">${esc(p.name)}</a><small>${esc(p.sku)} · ${esc(p.location)}</small>`,esc(p.category),`${p.size}<small>${esc(p.color)}</small>`,money(p.price),p.quantity,badge(p),button('Открыть',`go:details/${p.id}`,'secondary')]),'По вашему запросу ничего не найдено. Измените фильтры.')}<div class="pagination">${button('← Назад','prev','secondary')}<span>Страница ${page} из ${Math.ceil(rows.length/limit)||1}</span>${button('Вперёд →','next','secondary')}</div>`;
}
