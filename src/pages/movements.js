import {field,table,button} from '../components.js';
import {esc,today} from '../utils.js';
export function movements(s,id) {
  const old=id?s.movements.find(x=>x.id===id):null;
  if(id&&!old)return '<h2>Операция не найдена</h2><a href="#movements">К журналу</a>';
  const m=old||{productId:'',type:'receipt',quantity:1,date:today(),note:''};
  const options=s.products.map(p=>({id:p.id,name:p.sku+' · '+p.name+' · '+p.size+' · '+p.color}));
  const rows=s.movements.map(m=>[esc(m.date),esc(m.productName),m.type==='receipt'?'Поступление':'Списание',m.quantity,esc(m.note),`<div class="row-actions">${button('Изменить','go:movements/'+m.id,'secondary')}${button('Удалить','delete-movement:'+m.id,'danger')}</div>`]);
  return `<h2>Складские операции</h2><p class="muted">Поступление увеличивает остаток, списание уменьшает его. При изменении операции остаток пересчитывается.</p><section class="panel"><h2>${id?'Редактирование операции':'Новая операция'}</h2><form id="movement-form" novalidate><div class="form-grid">${field('Товар *','productId','select',m.productId,options)}${field('Операция *','type','select',m.type,[{id:'receipt',name:'Поступление'},{id:'issue',name:'Списание'}])}${field('Количество *','quantity','number',m.quantity)}${field('Дата *','date','date',m.date)}</div>${field('Основание *','note','textarea',m.note)}<div class="actions"><button type="submit">${id?'Сохранить операцию':'Провести операцию'}</button>${id?button('Отмена','go:movements','secondary'):'<button type="reset" class="secondary">Очистить форму</button>'}</div></form></section><section class="panel"><h2>Журнал движения</h2>${table(['Дата','Товар','Операция','Количество','Основание','Действия'],rows)}</section>`;
}
