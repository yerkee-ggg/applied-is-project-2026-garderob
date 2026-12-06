import {field,table,button} from '../components.js';
import {esc} from '../utils.js';
export function suppliersPage(s,id) {
  const item=id?s.suppliers.find(x=>x.id===id):null;
  if(id&&!item)return '<h2>Поставщик не найден</h2><a href="#suppliers">К поставщикам</a>';
  const p=item||{name:'',email:'',phone:'',city:''};
  const rows=s.suppliers.map(x=>[esc(x.name),esc(x.email),esc(x.phone),esc(x.city),`<div class="row-actions">${button('Изменить','go:suppliers/'+x.id,'secondary')}${button('Удалить','delete-supplier:'+x.id,'danger')}</div>`]);
  return `<h2>Поставщики</h2><p class="muted">Добавляйте компании и меняйте контакты прямо здесь.</p><section class="panel">${table(['Компания','Email','Телефон','Город','Действия'],rows)}</section>
  <section class="panel"><h2>${id?'Редактирование поставщика':'Новый поставщик'}</h2><form id="supplier-form" novalidate><div class="form-grid">${field('Компания *','name','text',p.name)}${field('Email *','email','email',p.email)}${field('Телефон +7 *','phone','tel',p.phone)}${field('Город *','city','text',p.city)}</div><div class="actions"><button type="submit">${id?'Сохранить поставщика':'Добавить поставщика'}</button>${id?button('Отмена','go:suppliers','secondary'):'<button type="reset" class="secondary">Очистить форму</button>'}</div></form></section>`;
}
