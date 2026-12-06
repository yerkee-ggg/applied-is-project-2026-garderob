import test from 'node:test';
import assert from 'node:assert/strict';
import {Store} from '../src/store.js';
import {MemoryRepository} from '../src/repository.js';
import {EventJournal} from '../src/journal.js';
import {eventLog} from '../src/pages/event-log.js';
import {today} from '../src/utils.js';

const setup=()=>{
  const repo=new MemoryRepository(), journal=new EventJournal(()=>new Date('2026-11-03T08:00:00Z'));
  return {s:new Store({repository:repo,journal}),repo,journal};
};
const movement=(p,quantity,type='receipt')=>({productId:p.id,quantity,type,date:today(),note:'Integration'});
test('I01 catalog → repository → fresh Store',()=>{
  const {s,repo}=setup(); assert.deepEqual(s.saveProduct({...s.products[0],sku:'CL-LAB6-001'}),{});
  assert.ok(new Store({repository:repo}).products.some(p=>p.sku==='CL-LAB6-001'));
});
test('I02 supplier → catalog → removal guard',()=>{
  const {s}=setup();const id=s.products[0].supplierId;
  assert.ok(s.deleteSupplier(id));assert.ok(s.suppliers.some(p=>p.id===id));
});
test('I03 receipt → stock → repository',()=>{
  const {s,repo}=setup();const p=s.products[0], q=p.quantity;
  assert.deepEqual(s.addMovement(movement(p,3)),{});assert.equal(repo.load().products[0].quantity,q+3);
});
test('I04 rejected issue → no persistence → audit',()=>{
  const {s,repo,journal}=setup();const p=s.products[0];
  assert.ok(s.addMovement(movement(p,p.quantity+1,'issue')).quantity);
  assert.equal(repo.load(),null);assert.equal(journal.recent()[0].ok,false);
});
test('I05 edit then reverse → stock restored',()=>{
  const {s,repo}=setup();const p=s.products[0],q=p.quantity;s.addMovement(movement(p,3));
  const id=s.movements[0].id;assert.deepEqual(s.saveMovement(movement(p,5),id),{});
  assert.equal(s.deleteMovement(id),'');assert.equal(repo.load().products[0].quantity,q);
});
test('I06 dictionary rename → linked product',()=>{
  const {s,repo}=setup();const p=s.products[0],old=p.category;
  assert.equal(s.saveDictionary('categories','New category',old),'');assert.equal(repo.load().products[0].category,'New category');
});
test('I07 workspace → custom section → snapshot',()=>{
  const {s,repo}=setup();assert.equal(s.addSection('Lab collections'),'');const key=s.customSections[0].key;
  assert.deepEqual(s.saveSectionDescription(key,'A description'),{});assert.equal(repo.load().customSections[0].description,'A description');
});
test('I08 invalid import → existing repository unaffected',()=>{
  const {s,repo}=setup();s.reset();const before=repo.load();assert.throws(()=>s.restore({...before,version:999}));
  assert.deepEqual(repo.load(),before);assert.deepEqual(s.snapshot(),before);
});
test('I09 storage failure → status flag and audit event',()=>{
  const s=new Store({repository:{load:()=>null,save(){throw new Error('disk');}}});
  s.reset();assert.equal(s.persistenceError,true);assert.equal(s.journal.recent()[0].type,'repository.save.failed');
});
test('I10 journal → settings markup',()=>{
  const {s,journal}=setup();s.addMovement(movement(s.products[0],2));const html=eventLog(journal.recent());
  assert.match(html,/Сохранение складской операции/);assert.match(html,/Выполнено/);
});

