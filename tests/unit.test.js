import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Store
} from '../src/store.js';
import {
  selectProducts
} from '../src/utils.js';
test('36 уникальных артикулов', () => {
  const s = new Store();
  assert.equal(s.products.length, 36);
  assert.equal(new Set(s.products.map(p => p.sku)).size, 36);
});
test('Фильтры и поиск применяются совместно', () => {
  const s = new Store(),
    r = selectProducts(s.products, {
      query: 'футболка',
      category: 'Футболки',
      size: 'M'
    });
  assert.equal(r.length, 1);
  assert.equal(r[0].size, 'M');
});
test('Числовая сортировка в двух направлениях', () => {
  const s = new Store();
  for (const direction of ['asc', 'desc']) {
    const r = selectProducts(s.products, {
      sort: 'price',
      direction
    });
    assert.ok(r.every((p, i) => !i || (direction === 'asc' ? r[i - 1].price <= p.price : r[i - 1].price >= p.price)));
  }
});
test('Защита от HTML сохраняется в утилите', async () => {
  const {
    esc
  } = await import('../src/utils.js');
  assert.equal(esc('<script>'), '&lt;script&gt;');
});
test('Создание и редактирование не затрагивает другой товар', () => {
  const s = new Store(),
    other = structuredClone(s.products[1]),
    p = {
      ...s.products[0],
      sku: 'CL-TEST',
      name: 'Тестовый товар'
    };
  assert.deepEqual(s.saveProduct(p), {});
  assert.equal(s.products.length, 37);
  assert.deepEqual(s.saveProduct({
    ...p,
    name: 'Изменено'
  }, 37), {});
  assert.deepEqual(s.products[1], other);
});
test('Дубликат артикула, дробный остаток и неверная цена отклонены', () => {
  const s = new Store(),
    p = {
      ...s.products[0],
      quantity: 1.5,
      price: -2
    };
  const e = s.saveProduct(p);
  assert.ok(e.sku && e.quantity && e.price);
  assert.equal(s.products.length, 36);
});
test('Списание сверх остатка атомарно отклонено', () => {
  const s = new Store(),
    p = s.products[1],
    before = p.quantity;
  assert.ok(s.addMovement({
    productId: p.id,
    type: 'issue',
    quantity: before + 1,
    date: '2026-10-20',
    note: 'Проверка'
  }).quantity);
  assert.equal(p.quantity, before);
  assert.equal(s.movements.length, 1);
});
test('Поступление и списание обновляют остаток и журнал', () => {
  const s = new Store(),
    p = s.products[0];
  for (const [type, quantity] of [
      ['receipt', 8],
      ['issue', 3]
    ]) assert.deepEqual(s.addMovement({
    productId: p.id,
    type,
    quantity,
    date: '2026-10-20',
    note: 'Тестовая операция'
  }), {});
  assert.equal(p.quantity, 5);
  assert.equal(s.movements.length, 3);
});
test('Удалённая запись и повторное удаление безопасны', () => {
  const s = new Store();
  assert.equal(s.deleteProduct(1), true);
  assert.equal(s.deleteProduct(1), false);
  assert.ok(s.saveProduct({
    ...s.products[0],
    sku: 'CL-UNIQUE'
  }, 1).name);
});
test('Поставщик проверяет email и телефон', () => {
  const s = new Store();
  assert.ok(s.saveSupplier({
    name: 'Тест',
    email: 'bad',
    phone: '123',
    city: 'Астана'
  }).email);
  assert.deepEqual(s.saveSupplier({
    name: 'Новый поставщик',
    email: 'new@example.com',
    phone: '+7 777 123 45 67',
    city: 'Астана'
  }), {});
  assert.equal(s.suppliers.length, 4);
});

test('Поставщика можно изменить без ложного дубликата email',()=>{const s=new Store(),p={...s.suppliers[0],name:'Изменённая компания'};assert.deepEqual(s.saveSupplier(p,p.id),{});assert.equal(s.suppliers[0].name,p.name);});
test('Поставщик с товарами защищён от удаления; свободный удаляется',()=>{const s=new Store();assert.match(s.deleteSupplier(1),/используется/);s.saveSupplier({name:'Свободный',email:'free@example.com',phone:'+7 777 123 45 67',city:'Астана'});assert.equal(s.deleteSupplier(4),'');assert.equal(s.suppliers.length,3);});
test('Изменение поступления пересчитывает остаток, удаление его отменяет',()=>{const s=new Store();s.addMovement({productId:1,type:'receipt',quantity:5,date:'2026-10-20',note:'Поставка'});const id=s.movements[0].id;assert.deepEqual(s.saveMovement({productId:1,type:'receipt',quantity:9,date:'2026-10-20',note:'Исправление'},id),{});assert.equal(s.products[0].quantity,9);assert.equal(s.deleteMovement(id),'');assert.equal(s.products[0].quantity,0);});
test('Отмена уже израсходованного поступления не меняет данные',()=>{const s=new Store();s.addMovement({productId:1,type:'receipt',quantity:5,date:'2026-10-20',note:'Поставка'});const id=s.movements[0].id;s.addMovement({productId:1,type:'issue',quantity:4,date:'2026-10-20',note:'Продажа'});const before=s.snapshot();assert.match(s.deleteMovement(id),/Нельзя/);assert.deepEqual(s.snapshot(),before);});
test('Изменение товара операции корректирует оба остатка',()=>{const s=new Store(),before=s.products[1].quantity;s.addMovement({productId:1,type:'receipt',quantity:5,date:'2026-10-20',note:'Поставка'});assert.deepEqual(s.saveMovement({productId:2,type:'receipt',quantity:3,date:'2026-10-20',note:'Исправление'},s.movements[0].id),{});assert.equal(s.products[0].quantity,0);assert.equal(s.products[1].quantity,before+3);});
test('Переименование справочника обновляет связанные товары',()=>{const s=new Store();assert.equal(s.saveDictionary('categories','Майки','Футболки'),'');assert.equal(s.products[0].category,'Майки');assert.ok(s.deleteDictionary('categories','Майки'));assert.equal(s.saveDictionary('sizes','48'),'');const p={...s.products[0],size:'48'};assert.deepEqual(s.saveProduct(p,p.id),{});});
test('Меню переименовывается и меняет порядок, обязательные разделы остаются',()=>{const s=new Store(),items=structuredClone(s.nav).reverse();items[0].label='Управление меню';items.find(x=>x.key==='settings').visible=false;assert.equal(s.saveNavigation(items),'');assert.equal(s.nav[0].key,'navigation');assert.equal(s.nav.find(x=>x.key==='settings').visible,true);});
test('Дублирующиеся названия меню отклоняются атомарно',()=>{const s=new Store(),items=structuredClone(s.nav),before=s.snapshot();items[1].label=items[0].label;assert.match(s.saveNavigation(items),/повторяться/);assert.deepEqual(s.snapshot(),before);});
test('Создание, изменение и удаление записей своего раздела',()=>{const s=new Store();assert.equal(s.addSection('Коллекции','Сезонные подборки'),'');const key=s.customSections[0].key,r={name:'Лето',notes:'Лёгкая одежда',quantity:12,date:'2026-10-20'};assert.deepEqual(s.saveCustomRecord(key,r),{});assert.deepEqual(s.saveCustomRecord(key,{...r,name:'Зима'},1),{});assert.equal(s.customSections[0].records[0].name,'Зима');assert.equal(s.deleteCustomRecord(key,1),true);assert.equal(s.customSections[0].records.length,0);});
test('Собственный раздел можно удалить, основной — нельзя',()=>{const s=new Store();s.addSection('Коллекции');const key=s.customSections[0].key;assert.ok(s.deleteSection('catalog'));assert.equal(s.deleteSection(key),'');assert.ok(!s.nav.some(x=>x.key===key));});
test('Экспорт и импорт восстанавливают все сущности',()=>{const a=new Store();a.addSection('Коллекции');a.saveDictionary('colors','Красный');a.saveSettings({...a.settings,shop:'Мой магазин',accent:'#643b6a'});const snapshot=a.snapshot(),b=new Store();b.restore(snapshot);assert.deepEqual(b.snapshot(),snapshot);});
test('Повреждённый импорт не меняет текущие данные',()=>{const s=new Store(),before=s.snapshot(),bad=s.snapshot();bad.products[0].quantity=-1;assert.throws(()=>s.restore(bad),/Неверный формат/);assert.deepEqual(s.snapshot(),before);});
test('Импорт отклоняет подменённый маршрут и неполные настройки',()=>{const s=new Store(),bad=s.snapshot();bad.nav.push({key:'javascript:bad',label:'Неверный',visible:true});assert.throws(()=>s.restore(bad));const bad2=s.snapshot();delete bad2.settings.currency;assert.throws(()=>s.restore(bad2));});
test('Сохранение в localStorage переживает новый экземпляр Store',()=>{const values=new Map(),descriptor=Object.getOwnPropertyDescriptor(globalThis,'localStorage');Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)}});try{const a=new Store({persist:true});a.saveSettings({...a.settings,shop:'Сохранённый магазин'});const b=new Store({persist:true});assert.equal(b.settings.shop,'Сохранённый магазин');}finally{if(descriptor)Object.defineProperty(globalThis,'localStorage',descriptor);else delete globalThis.localStorage;}});
test('Сброс возвращает исходный набор и меню',()=>{const s=new Store();s.deleteProduct(1);s.addSection('Мой раздел');s.reset();assert.equal(s.products.length,36);assert.equal(s.customSections.length,0);assert.equal(s.nav.length,7);});
