import {validateMovement} from '../validation.js';
import {nextId, signedQuantity as sign} from '../domain.js';

export class MovementService {
  constructor(state) { this.state = state; }
  addMovement(m){return this.saveMovement(m);}
  saveMovement(m,id) {
    const previous=id?this.state.movements.find(x=>x.id===id):null;
    if(id&&!previous)return {note:'Операция уже удалена'};
    const proposed=new Map(this.state.products.map(p=>[p.id,p.quantity]));
    if(previous&&proposed.has(previous.productId))proposed.set(previous.productId,proposed.get(previous.productId)-sign(previous));
    const p=this.state.products.find(x=>x.id===m.productId);
    const errors=validateMovement(m,p?{...p,quantity:proposed.get(p.id)}:undefined);
    if(Object.keys(errors).length)return errors;
    proposed.set(p.id,proposed.get(p.id)+sign(m));
    if([...proposed.values()].some(q=>!Number.isInteger(q)||q<0||q>100000))return {quantity:'Изменение нарушит остаток. Проверьте связанные операции и текущий остаток.'};
    for(const product of this.state.products)product.quantity=proposed.get(product.id);
    const value={...m,id:id||nextId(this.state.movements),productName:p.name};
    if(id)this.state.movements[this.state.movements.findIndex(x=>x.id===id)]=value;else this.state.movements.unshift(value);
    this.state.commit('save.movement');return {};
  }
  deleteMovement(id) {
    const i=this.state.movements.findIndex(x=>x.id===id);if(i<0)return 'Операция не найдена';
    const old=this.state.movements[i],p=this.state.products.find(x=>x.id===old.productId);
    if(p){const q=p.quantity-sign(old);if(q<0||q>100000)return 'Нельзя отменить операцию: получился бы недопустимый остаток. Сначала исправьте связанные операции.';p.quantity=q;}
    this.state.movements.splice(i,1);this.state.commit('delete.movement');return '';
  }
}
