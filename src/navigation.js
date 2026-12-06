import {
  esc
} from './utils.js';
export const sections = [
  ['dashboard', 'Обзор', '01'],
  ['catalog', 'Каталог одежды', '02'],
  ['create', 'Новый товар', '03'],
  ['movements', 'Движение товара', '04'],
  ['suppliers', 'Поставщики', '05'],
  ['settings', 'Настройки', '06']
];
export function navigation(route, items) {
  return `<nav aria-label="Основные разделы">${items.filter(item=>item.visible).map((item,index)=>`<a href="#${esc(item.key)}" ${route===item.key?'aria-current="page"':''}><span>${String(index+1).padStart(2,'0')}</span>${esc(item.label)}</a>`).join('')}</nav>`;
}
