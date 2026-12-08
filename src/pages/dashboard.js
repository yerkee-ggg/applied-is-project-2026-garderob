import {
  stat,
  table,
  badge,
  button
} from '../components.js';
import {
  esc,
  money
} from '../utils.js';
export function dashboard(s) {
  const low=s.catalogService.lowStock(), totals=s.catalogService.stockTotals();
  return `<div class="hero"><div><span class="eyebrow">РАБОЧЕЕ МЕСТО КЛАДОВЩИКА</span><h2>Склад под контролем</h2><p>Размеры, цвета и остатки коллекции в одном месте.</p>${button('Открыть каталог','go:catalog')}${button('Принять поставку','go:movements','secondary')}${button('Печать отчёта','print-report','secondary')}</div><div class="hero-mark">G<span>одежда · склад · учёт</span></div></div><div class="stats">${stat('Товарных позиций',s.products.length,'Отдельный артикул на размер и цвет')}${stat('Единиц на складе',totals.units,'Текущий остаток')}${stat('Стоимость запаса',money(totals.value),'По учётным ценам')}${stat('Требуют внимания',low.length,'Остаток ниже или равен минимуму')}</div><section class="panel"><div class="section-heading"><h2>Нужно пополнить</h2><span>Контроль минимальных остатков</span></div>${table(['Товар','Артикул','Размер','Остаток','Статус'],low.map(p=>[`<a href="#details/${p.id}">${esc(p.name)}</a>`,esc(p.sku),p.size,p.quantity,badge(p)]))}</section>`;
}
