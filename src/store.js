import {seedProducts, seedMovements, suppliers, categories, sizes, colors} from './data.js';
import {validateProduct, validateSupplier, validateMovement} from './validation.js';
import {defaultNavigation, defaultSettings} from './config.js';
import {today} from './utils.js';
import {CatalogService} from './services/catalog.js';
import {SupplierService} from './services/supplier.js';
import {MovementService} from './services/movement.js';
import {WorkspaceService} from './services/workspace.js';
import {MemoryRepository, BrowserRepository, SqliteRepository} from './repository.js';
import {EventJournal} from './journal.js';
export class Store {
  constructor({persist=false, repository, journal=new EventJournal()}={}) {
    this.repository=repository ?? (persist && typeof localStorage!=='undefined' ? new BrowserRepository(localStorage) : new MemoryRepository());
    this.journal=journal;
    this.catalogService=new CatalogService(this);
    this.supplierService=new SupplierService(this);
    this.movementService=new MovementService(this);
    this.workspaceService=new WorkspaceService(this);
 this.persistenceError=false; this.loadError=false;
    this.defaults();
    {
      try { const saved=this.repository.load(); if(saved)this.restore(saved,false); }
      catch {this.loadError=true;this.journal.record('repository.load.failed',false);}
    }
  }
  defaults() {
    this.products=seedProducts(); this.suppliers=structuredClone(suppliers); this.movements=seedMovements();
    this.settings=structuredClone(defaultSettings); this.nav=structuredClone(defaultNavigation);
    this.dictionaries={categories:[...categories],sizes:[...sizes],colors:[...colors]}; this.customSections=[];
  }
  snapshot() {
    return structuredClone({version:2,products:this.products,suppliers:this.suppliers,movements:this.movements,settings:this.settings,nav:this.nav,dictionaries:this.dictionaries,customSections:this.customSections});
  }
  commit(event='workspace.update') {
    try {
      this.repository.save(this.snapshot());
      this.persistenceError=false;
      this.journal.record(event,true);
    } catch {
      this.persistenceError=true;
      this.journal.record('repository.save.failed',false);
    }
  }
  reset() {this.defaults();this.commit('workspace.reset');}
  restore(data,save=true) {
    // Проверка резервной копии выполняется целиком до замены текущего состояния.
    const fail=()=>{throw new Error('Неверный формат резервной копии. Текущие данные сохранены.');};
    const string=(v,min=0,max=500)=>typeof v==='string'&&v.length>=min&&v.length<=max;
    const integer=v=>Number.isSafeInteger(v)&&v>0;
    const unique=rows=>new Set(rows.map(x=>x.id)).size===rows.length&&rows.every(x=>integer(x.id));
    const date=v=>string(v,10,10)&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
    if(!data||data.version!==2)fail();
    for(const key of ['products','suppliers','movements','nav','customSections'])if(!Array.isArray(data[key])||data[key].length>10000)fail();
    if(!data.dictionaries||!data.settings)fail();
    for(const key of ['categories','sizes','colors']){
      const values=data.dictionaries[key];
      if(!Array.isArray(values)||!values.length||values.length>200||values.some(x=>!string(x,1,40))||new Set(values.map(x=>x.toLowerCase())).size!==values.length)fail();
    }
    if(!unique(data.products)||!unique(data.suppliers)||!unique(data.movements))fail();
    for(const s of data.suppliers) {
      if(!['name','email','phone','city'].every(k=>string(s[k])))fail();
      if(Object.keys(validateSupplier(s,data.suppliers,s.id)).length)fail();
    }
    for(const p of data.products) {
      if(!['name','sku','description','category','size','color','location','date'].every(k=>string(p[k]))||typeof p.active!=='boolean'||!date(p.date))fail();
      if(Object.keys(validateProduct(p,data.products,data.suppliers,p.id,data.dictionaries)).length)fail();
    }
    for(const m of data.movements)if(!integer(m.productId)||!['receipt','issue'].includes(m.type)||!integer(m.quantity)||m.quantity>100000||!date(m.date)||m.date>today()||!string(m.note,3,200)||!string(m.productName,1,100))fail();
    if(Object.keys(this.validateSettings(data.settings)).length)fail();
    const keys=data.nav.map(x=>x.key);
    if(new Set(keys).size!==keys.length||data.nav.some(x=>!string(x.key,1,70)||!string(x.label,2,40)||typeof x.visible!=='boolean'))fail();
    for(const item of defaultNavigation)if(!keys.includes(item.key))fail();
    if(!data.nav.find(x=>x.key==='navigation')?.visible||!data.nav.find(x=>x.key==='settings')?.visible)fail();
    if(data.customSections.length>50||new Set(data.customSections.map(x=>x.key)).size!==data.customSections.length)fail();
    for(const s of data.customSections){
      if(!/^custom-[a-z0-9-]+$/.test(s.key)||!keys.includes(s.key)||!string(s.description,0,300)||!Array.isArray(s.records)||s.records.length>10000||!unique(s.records))fail();
      for(const r of s.records)if(Object.keys(this.validateCustomRecord(r)).length)fail();
    }
    if(data.nav.some(x=>!defaultNavigation.some(n=>n.key===x.key)&&!data.customSections.some(s=>s.key===x.key)))fail();
    const copy=structuredClone(data);
    for(const key of ['products','suppliers','movements','settings','nav','dictionaries','customSections'])this[key]=copy[key];
    if(save)this.commit('backup.restore');
  }
  execute(service, method, args) {
    const result=service[method](...args);
    if(result===false||(typeof result==='string'&&result)||(result&&typeof result==='object'&&Object.keys(result).length)){
      this.journal.record(method+'.rejected',false);
    }
    return result;
  }
  saveSectionDescription(...args) { return this.execute(this.workspaceService,'saveSectionDescription',args); }
  saveProduct(...args) { return this.execute(this.catalogService,'saveProduct',args); }
  deleteProduct(...args) { return this.execute(this.catalogService,'deleteProduct',args); }
  saveDictionary(...args) { return this.execute(this.catalogService,'saveDictionary',args); }
  deleteDictionary(...args) { return this.execute(this.catalogService,'deleteDictionary',args); }
  saveSupplier(...args) { return this.execute(this.supplierService,'saveSupplier',args); }
  deleteSupplier(...args) { return this.execute(this.supplierService,'deleteSupplier',args); }
  addMovement(...args) { return this.execute(this.movementService,'addMovement',args); }
  saveMovement(...args) { return this.execute(this.movementService,'saveMovement',args); }
  deleteMovement(...args) { return this.execute(this.movementService,'deleteMovement',args); }
  validateSettings(...args) { return this.workspaceService.validateSettings(...args); }
  saveSettings(...args) { return this.execute(this.workspaceService,'saveSettings',args); }
  saveNavigation(...args) { return this.execute(this.workspaceService,'saveNavigation',args); }
  addSection(...args) { return this.execute(this.workspaceService,'addSection',args); }
  deleteSection(...args) { return this.execute(this.workspaceService,'deleteSection',args); }
  validateCustomRecord(...args) { return this.workspaceService.validateCustomRecord(...args); }
  saveCustomRecord(...args) { return this.execute(this.workspaceService,'saveCustomRecord',args); }
  deleteCustomRecord(...args) { return this.execute(this.workspaceService,'deleteCustomRecord',args); }
}
const sqlite = typeof window !== 'undefined' && location.port && document.querySelector('meta[name="stock-storage"]')?.content === 'sqlite';
export const store=new Store(sqlite ? {repository:new SqliteRepository()} : {persist:true});
if(sqlite && !store.loadError && store.repository.revision===0)store.commit('database.initialize');

