import {field,table,button} from '../components.js';
import {esc,today} from '../utils.js';
export function customPage(s,key,id) {
 const section=s.customSections.find(x=>x.key===key),nav=s.nav.find(x=>x.key===key);
 if(!section||!nav)return '<h2>Раздел не найден</h2><a href="#navigation">Управление разделами</a>';
 const p=id?section.records.find(x=>x.id===id):{name:'',notes:'',quantity:0,date:today()};
 if(!p)return '<h2>Запись не найдена</h2><a href="#'+esc(key)+'">К разделу</a>';
 const rows=section.records.map(r=>[esc(r.name),r.quantity,esc(r.date),esc(r.notes),`<div class="row-actions">${button('Изменить','go:'+key+'/'+r.id,'secondary')}${button('Удалить','delete-custom:'+key+'|'+r.id,'danger')}</div>`]);
 return `<h2>${esc(nav.label)}</h2><p class="muted">${esc(section.description||'Ваш раздел с собственными записями.')}</p><section class="panel">${table(['Название','Количество','Дата','Примечание','Действия'],rows,'Записей пока нет. Добавьте первую запись ниже.')}</section><section class="panel form-panel"><h2>${id?'Редактировать запись':'Новая запись'}</h2><form id="custom-form" data-key="${esc(key)}" novalidate><div class="form-grid">${field('Название *','name','text',p.name)}${field('Количество *','quantity','number',p.quantity)}${field('Дата *','date','date',p.date)}</div>${field('Примечание','notes','textarea',p.notes)}<div class="actions"><button type="submit">Сохранить запись</button>${id?button('Отмена','go:'+key,'secondary'):'<button type="reset" class="secondary">Очистить форму</button>'}</div></form></section><section class="panel form-panel"><h2>Описание раздела</h2><form id="section-description-form" data-key="${esc(key)}" novalidate>${field('Описание до 300 символов','sectionDescription','textarea',section.description)}<button type="submit">Сохранить описание</button></form></section>`;
}
