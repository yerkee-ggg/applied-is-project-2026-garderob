import {validateSupplier} from '../validation.js';
import {nextId} from '../domain.js';

export class SupplierService {
  constructor(state) { this.state = state; }
  saveSupplier(s,id) {
    const errors=validateSupplier(s,this.state.suppliers,id);if(Object.keys(errors).length)return errors;
    if(id){const i=this.state.suppliers.findIndex(x=>x.id===id);if(i<0)return {name:'Поставщик уже удалён'};this.state.suppliers[i]={...s,id};}
    else this.state.suppliers.push({...s,id:nextId(this.state.suppliers)});
    this.state.commit('save.supplier');return {};
  }
  deleteSupplier(id) {
    if(this.state.products.some(p=>p.supplierId===id))return 'Поставщик используется в товарах. Сначала выберите для них другого поставщика.';
    const i=this.state.suppliers.findIndex(s=>s.id===id);if(i<0)return 'Поставщик не найден';
    this.state.suppliers.splice(i,1);this.state.commit('delete.supplier');return '';
  }
}
