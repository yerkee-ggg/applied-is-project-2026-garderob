import { button, badge, table } from '../components.js';
import { esc, money } from '../utils.js';

export function details(s, id) {
  const p = s.products.find(x => x.id === id);
  if (!p) return '<section class="panel"><h2>Товар не найден</h2><p>Запись могла быть удалена.</p><a href="#catalog">Вернуться в каталог</a></section>';
  const supplier = s.suppliers.find(x => x.id === p.supplierId);
  const attributes = {
    'Цена': money(p.price), 'Остаток': p.quantity + ' шт.',
    'Минимум': p.minStock + ' шт.', 'Поставщик': supplier?.name ?? 'Не указан',
    'Дата учёта': p.date, 'Ассортимент': p.active ? 'Активный' : 'Архивный'
  };
  const attributeRows = Object.entries(attributes)
    .map(([key, value]) => `<div><dt>${esc(key)}</dt><dd>${esc(value)}</dd></div>`).join('');
  const history = s.movements.filter(m => m.productId === id)
    .map(m => [m.date, m.type === 'receipt' ? 'Поступление' : 'Списание', m.quantity, esc(m.note)]);
  return `<div class="section-heading">
    <div><span class="eyebrow">КАРТОЧКА ТОВАРА · ${esc(p.sku)}</span><h2>${esc(p.name)}</h2></div>
    ${button('В каталог', 'go:catalog', 'secondary')}
  </div><section class="panel">
    <div class="detail-head"><div class="product-monogram">${esc(p.size)}</div>
      <div><h2>${esc(p.category)}</h2><p>${esc(p.color)} · Ячейка ${esc(p.location)}</p>${badge(p)}</div>
    </div><dl class="detail-grid">${attributeRows}</dl>
    <p>${esc(p.description || 'Описание не задано')}</p>
    <div class="actions">${button('Редактировать', 'go:edit/' + id)}${button('Удалить товар', 'delete:' + id, 'danger')}</div>
  </section><section class="panel"><h2>История операций</h2>
    ${table(['Дата', 'Тип', 'Количество', 'Основание'], history, 'Операций пока нет')}
  </section>`;
}
