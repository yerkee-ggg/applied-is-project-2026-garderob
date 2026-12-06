import {validateProduct} from '../validation.js';
import {nextId} from '../domain.js';

export class CatalogService {
  constructor(state) { this.state = state; }
  lowStock() { return this.state.products.filter(p=>p.quantity<=p.minStock); }
  stockTotals() {
    return this.state.products.reduce((total,p)=>({
      units:total.units+p.quantity, value:total.value+p.quantity*p.price
    }),{units:0,value:0});
  }
  nextProductId() {
    return Math.max(nextId(this.state.products),
      this.state.movements.reduce((id,m)=>Math.max(id,m.productId+1),1));
  }
  saveProduct(p,id) {
    const errors=validateProduct(p,this.state.products,this.state.suppliers,id,this.state.dictionaries);
    if(Object.keys(errors).length)return errors;
    if(id){const index=this.state.products.findIndex(x=>x.id===id);if(index<0)return {name:'Товар уже удалён'};this.state.products[index]={...p,id};}
    else this.state.products.push({...p,id:this.nextProductId()});
    this.state.commit('save.product');return {};
  }
  deleteProduct(id) {const i=this.state.products.findIndex(x=>x.id===id);if(i<0)return false;this.state.products.splice(i,1);this.state.commit('delete.product');return true;}
  saveDictionary(kind,value,oldValue) {
    const list=this.state.dictionaries[kind];if(!list)return 'Справочник не найден';
    value=value.trim();if(!value||value.length>40)return 'Значение от 1 до 40 символов';
    if(list.some(x=>x!==oldValue&&x.toLowerCase()===value.toLowerCase()))return 'Такое значение уже существует';
    if(oldValue!==undefined){const i=list.indexOf(oldValue);if(i<0)return 'Значение не найдено';list[i]=value;const attr={categories:'category',sizes:'size',colors:'color'}[kind];for(const p of this.state.products)if(p[attr]===oldValue)p[attr]=value;}
    else {if(list.length>=200)return 'В справочнике максимум 200 значений';list.push(value);}this.state.commit('save.dictionary');return '';
  }
  deleteDictionary(kind,value) {
    const list=this.state.dictionaries[kind],attr={categories:'category',sizes:'size',colors:'color'}[kind];
    if(!list||!list.includes(value))return 'Значение не найдено';
    if(list.length===1)return 'В справочнике должно остаться хотя бы одно значение';
    if(this.state.products.some(p=>p[attr]===value))return 'Значение используется в товарах. Сначала измените их характеристики.';
    list.splice(list.indexOf(value),1);this.state.commit('delete.dictionary');return '';
  }
}
