import {
  categories,
  sizes,
  colors
} from '../data.js';
import {
  field,
  button
} from '../components.js';
import {
  today
} from '../utils.js';
export function productForm(s, id) {
  const {categories, sizes, colors} = s.dictionaries;
  const p = id ? s.products.find(x => x.id === id) : {
    date: today(),
    active: true,
    quantity: 0,
    minStock: 5
  };
  if (!p) return '<h2>Товар не найден</h2><a href="#catalog">Вернуться в каталог</a>';
  return `<div class="section-heading"><div><h2>${id?'Редактирование товара':'Новый товар'}</h2><p>Каждая комбинация размера и цвета имеет собственный артикул</p></div>${button('В каталог','go:catalog','secondary')}</div><section class="panel form-panel"><form id="product-form" novalidate><p class="muted">Все поля обязательны, кроме описания. Чекбокс задаёт доступность товара.</p><div class="form-grid">${field('Название *','name','text',p.name)}${field('Артикул *','sku','text',p.sku)}${field('Категория *','category','select',p.category,categories)}${field('Размер *','size','select',p.size,sizes)}${field('Цвет *','color','select',p.color,colors)}${field('Учётная цена ('+s.settings.currency+') *','price','number',p.price)}${field('Остаток шт *','quantity','number',p.quantity)}${field('Минимальный остаток *','minStock','number',p.minStock)}${field('Поставщик *','supplierId','select',p.supplierId,s.suppliers)}${field('Ячейка A-1 … C-99 *','location','text',p.location)}${field('Дата учёта *','date','date',p.date)}${field('Активный ассортимент','active','checkbox',p.active)}</div>${field('Описание до 500 символов','description','textarea',p.description)}<div class="actions"><button type="submit">Сохранить товар</button>${button('Отмена','go:catalog','secondary')}<button type="reset" class="secondary">Сбросить форму</button></div></form></section>`;
}

