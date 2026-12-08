import {store} from './store.js';
import {printStockReport} from './print-report.js';
import {navigation} from './navigation.js';
import {notify,confirmDialog,showErrors} from './components.js';
import {esc,setCurrency,today} from './utils.js';
import {normalizeProduct} from './model.js';
import {dashboard} from './pages/dashboard.js';
import {catalog,catalogRows} from './pages/catalog.js';
import {productForm} from './pages/product-form.js';
import {details} from './pages/details.js';
import {movements} from './pages/movements.js';
import {suppliersPage} from './pages/suppliers.js';
import {settings} from './pages/settings.js';
import {navigationPage} from './pages/navigation-editor.js';
import {customPage} from './pages/custom-section.js';
const filters={query:'',category:'',size:'',stock:'',sort:'name',direction:'asc',page:1};
let current='',dirty=false;
function navigate(target) {
  if(dirty)confirmDialog('Несохранённые изменения','Покинуть форму и потерять введённые изменения?',()=>{dirty=false;location.hash=target;});
  else location.hash=target;
}
function saved(message) {
  dirty=false;
  notify(store.persistenceError?message+'. Не удалось записать данные в браузер: экспортируйте резервную копию.':message,store.persistenceError?'warning':'success');
}
function refreshTo(route) {dirty=false;if(current===route)render();else location.hash=route;}
function render() {
  const route=location.hash.slice(1)||'dashboard';
  if(dirty&&route!==current){history.replaceState(null,'','#'+current);navigate(route);return;}
  current=route;dirty=false;
  const [key,param]=route.split('/'),id=Number(param);
  setCurrency(store.settings.currency);
  let content;
  switch(key) {
    case 'dashboard':content=dashboard(store);break;
    case 'catalog':content=catalog(store,filters);break;
    case 'create':content=productForm(store);break;
    case 'edit':content=productForm(store,id);break;
    case 'details':content=details(store,id);break;
    case 'movements':content=movements(store,id);break;
    case 'suppliers':content=suppliersPage(store,id);break;
    case 'settings':content=settings(store);break;
    case 'navigation':content=navigationPage(store);break;
    default:content=key.startsWith('custom-')?customPage(store,key,id):'<h2>Раздел не найден</h2><a href="#dashboard">На главную</a>';
  }
  document.body.classList.toggle('compact',store.settings.compact);
  document.documentElement.style.setProperty('--green',store.settings.accent);
  const active=['details','edit'].includes(key)?'catalog':key;
  const label=store.nav.find(x=>x.key===active)?.label||'Товары';
  document.querySelector('#app').innerHTML=`
    <header class="topbar"><div class="topbar-inner">
      <a class="brand" href="#dashboard"><span>G</span><div>${esc(store.settings.shop)}<small>${esc(store.settings.subtitle)}</small></div></a>
      <div class="topbar-status"><span class="status-dot"></span>Рабочее пространство<span class="user">${esc(window.garderobUser||store.settings.operator)}</span><button type="button" class="secondary logout-button" data-action="logout">Выйти</button></div>
    </div></header>
    <div class="nav-shell"><div class="nav-inner">${navigation(active,store.nav)}<span class="currency-label">${esc(store.settings.currency)}</span></div></div>
    <div class="workspace"><main id="main" tabindex="-1"><div class="page-context"><span>Рабочее пространство / ${esc(label)}</span><span>Сохранение в браузере · ${store.products.length} товаров</span></div>${content}</main>
    <footer>${esc(store.settings.shop)} / Данные сохраняются в этом браузере · ${esc(store.settings.currency)}</footer></div>`;
  bindForms(key,id);bindCatalog();bindImport();
}
function bindCatalog() {
  if(!document.querySelector('#search'))return;
  document.querySelector('#search').addEventListener('input',e=>{filters.query=e.target.value;filters.page=1;updateResults();});
  for(const key of ['category','size','stock','sort'])document.querySelector('#'+key).addEventListener('change',e=>{filters[key]=e.target.value;filters.page=1;updateResults();});
}
function updateResults(){document.querySelector('#catalog-results').innerHTML=catalogRows(store,filters);}
function onSubmit(selector,handler) {
  document.querySelector(selector)?.addEventListener('submit',e=>{e.preventDefault();handler(e.target);});
}
function message(selector,error) {const el=document.querySelector(selector);if(el)el.textContent=error;if(error)notify(error,'error');return !error;}
function bindForms(routeKey,id) {
  for(const form of document.querySelectorAll('form')) {
    form.addEventListener('input',e=>{dirty=true;const error=e.target.name?form.querySelector('#error-'+e.target.name):null;if(error)error.textContent='';e.target.removeAttribute('aria-invalid');});
    form.addEventListener('change',()=>dirty=true);
    form.addEventListener('reset',()=>setTimeout(()=>{dirty=false;showErrors(form,{});},0));
  }
  onSubmit('#product-form',form=>{if(showErrors(form,store.saveProduct(normalizeProduct(form),id||undefined))){saved(id?'Изменения сохранены':'Товар добавлен');refreshTo('catalog');}});
  onSubmit('#supplier-form',form=>{if(showErrors(form,store.saveSupplier(Object.fromEntries(new FormData(form)),id||undefined))){saved(id?'Поставщик изменён':'Поставщик добавлен');refreshTo('suppliers');}});
  onSubmit('#movement-form',form=>{
    const m=Object.fromEntries(new FormData(form));m.quantity=m.quantity===''?NaN:Number(m.quantity);m.productId=Number(m.productId);
    if(showErrors(form,store.saveMovement(m,id||undefined))){saved(id?'Операция изменена, остатки пересчитаны':'Операция проведена, остаток обновлён');refreshTo('movements');}
  });
  onSubmit('#settings-form',form=>{
    const s=Object.fromEntries(new FormData(form));s.shop=s.shop.trim();s.subtitle=s.subtitle.trim();s.operator=s.operator.trim();s.compact=form.elements.compact.checked;
    if(showErrors(form,store.saveSettings(s))){saved('Настройки применены');render();}
  });
  onSubmit('#dictionary-form',form=>{
    const old=form.elements.oldValue.value||undefined;
    const error=store.saveDictionary(form.elements.kind.value,form.elements.value.value,old);
    if(message('#dictionary-error',error)){saved(old?'Значение и связанные товары обновлены':'Значение добавлено');render();}
  });
  const dictForm=document.querySelector('#dictionary-form');
  dictForm?.elements.kind.addEventListener('change',()=>{
    dictForm.elements.oldValue.innerHTML='<option value="">Добавить новое</option>'+store.dictionaries[dictForm.elements.kind.value].map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('');dictForm.elements.value.value='';
  });
  dictForm?.elements.oldValue.addEventListener('change',()=>dictForm.elements.value.value=dictForm.elements.oldValue.value);
  onSubmit('#navigation-form',form=>{
    const items=[...form.querySelectorAll('tbody tr')].map(row=>({key:row.dataset.key,label:row.querySelector('[data-nav-label]').value,visible:row.querySelector('[data-nav-visible]').checked}));
    if(message('#navigation-error',store.saveNavigation(items))){saved('Меню сохранено');render();}
  });
  onSubmit('#section-form',form=>{
    if(message('#section-error',store.addSection(form.elements.label.value,form.elements.description.value))){saved('Раздел создан и добавлен в меню');render();}
  });
  onSubmit('#custom-form',form=>{
    const r=Object.fromEntries(new FormData(form));r.quantity=r.quantity===''?NaN:Number(r.quantity);
    if(showErrors(form,store.saveCustomRecord(form.dataset.key,r,id||undefined))){saved(id?'Запись изменена':'Запись добавлена');refreshTo(routeKey);}
  });
  onSubmit('#section-description-form',form=>{
    const errors=store.saveSectionDescription(form.dataset.key,form.elements.sectionDescription.value);
    if(showErrors(form,errors)){saved('Описание сохранено');render();}
  });
}
function bindImport() {
  document.querySelector('#import-file')?.addEventListener('change',async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    if(file.size>20*1024*1024){notify('Файл больше 20 МБ. Выберите резервную копию меньшего размера.','error');return;}
    try {
      const data=JSON.parse(await file.text());
      confirmDialog('Заменить все данные?','Импорт заменит товары, поставщиков, операции, настройки и собственные разделы. Перед этим сохраните свою резервную копию.',()=>{
        try{store.restore(data);Object.assign(filters,{query:'',category:'',size:'',stock:'',page:1});saved('Данные импортированы');render();}
        catch(error){notify(error.message,'error');}
      });
    } catch {notify('Не удалось прочитать JSON. Текущие данные сохранены.','error');}
  });
}
function exportData() {
  const blob=new Blob([JSON.stringify(store.snapshot(),null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='garderob-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);notify('Резервная копия подготовлена');
}
function deleteEntity(title,text,operation,route) {
  confirmDialog(title,text,()=>{
    const error=operation();if(error){notify(error,'error');return;}
    saved('Удаление выполнено');refreshTo(route);
  });
}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-action]')?.dataset.action;
  if(!action){const link=e.target.closest('a[href^="#"]');if(link){e.preventDefault();navigate(link.getAttribute('href').slice(1));}return;}
  const separator=action.indexOf(':'),type=separator<0?action:action.slice(0,separator),arg=separator<0?'':action.slice(separator+1);
  switch(type) {
    case 'go':navigate(arg);break;
    case 'print-report':printStockReport(store,current==='catalog'?filters:undefined);break;
    case 'delete':notify('Удаление требует подтверждения','warning');deleteEntity('Удалить товар?','Товар будет удалён. История операций останется в журнале.',()=>store.deleteProduct(Number(arg))?'':'Товар уже отсутствует','catalog');break;
    case 'delete-supplier':deleteEntity('Удалить поставщика?','Удалить компанию из справочника? Используемый в товарах поставщик не будет удалён.',()=>store.deleteSupplier(Number(arg)),'suppliers');break;
    case 'delete-movement':deleteEntity('Удалить складскую операцию?','Операция будет отменена, остаток товара пересчитается. Отрицательный остаток запрещён.',()=>store.deleteMovement(Number(arg)),'movements');break;
    case 'delete-dictionary':{const[kind,value]=arg.split('|');deleteEntity('Удалить значение?','Удаление доступно, если значение не используется в товарах.',()=>store.deleteDictionary(kind,decodeURIComponent(value)),'settings');break;}
    case 'nav-move':{
      const[key,direction]=arg.split('|'),row=[...document.querySelectorAll('#navigation-form tbody tr')].find(x=>x.dataset.key===key);
      if(!row)return;
      if(direction==='up'&&row.previousElementSibling)row.parentElement.insertBefore(row,row.previousElementSibling);
      if(direction==='down'&&row.nextElementSibling)row.parentElement.insertBefore(row.nextElementSibling,row);
      dirty=true;row.querySelector('[data-nav-label]').focus();break;
    }
    case 'delete-section':deleteEntity('Удалить свой раздел?','Все записи этого раздела будут удалены. Экспортируйте копию, если они нужны.',()=>store.deleteSection(arg),'navigation');break;
    case 'delete-custom':{const[key,recordId]=arg.split('|');deleteEntity('Удалить запись?','Запись будет удалена из вашего раздела.',()=>store.deleteCustomRecord(key,Number(recordId))?'':'Запись не найдена',key);break;}
    case 'direction':filters.direction=filters.direction==='asc'?'desc':'asc';render();break;
    case 'reset-filters':Object.assign(filters,{query:'',category:'',size:'',stock:'',sort:'name',direction:'asc',page:1});render();break;
    case 'prev':case 'next':filters.page+=type==='prev'?-1:1;updateResults();break;
    case 'export-data':exportData();break;
    case 'import-data':document.querySelector('#import-file').click();break;
    case 'reset-data':confirmDialog('Восстановить демоданные?','Все ваши изменения и собственные разделы будут заменены исходными данными. Сначала экспортируйте копию.',()=>{store.reset();Object.assign(filters,{query:'',category:'',size:'',stock:'',page:1});saved('Демоданные восстановлены');render();});break;
    case 'help':notify('Товары, поставщики и операции редактируются кнопкой «Изменить». В «Моих разделах» настройте меню; резервные копии — в настройках.','info');break;
  }
});
window.addEventListener('hashchange',render);
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
window.addEventListener('storage',e=>{if(e.key==='garderob-stock-v2')notify('Данные изменены в другой вкладке. Завершите ввод и обновите страницу, чтобы загрузить их.','info');});
render();
if(store.loadError)notify('Сохранённые данные не удалось прочитать. Открыт демонстрационный набор; при необходимости импортируйте резервную копию.','warning');
