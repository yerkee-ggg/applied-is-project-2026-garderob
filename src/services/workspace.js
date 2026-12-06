import {nextId} from '../domain.js';

export class WorkspaceService {
  constructor(state) { this.state = state; }
  validateSettings(s) {
    const e={};
    if(typeof s.shop!=='string'||s.shop.trim().length<2||s.shop.length>50)e.shop='Название от 2 до 50 символов';
    if(typeof s.subtitle!=='string'||s.subtitle.trim().length<2||s.subtitle.length>80)e.subtitle='Подзаголовок от 2 до 80 символов';
    if(typeof s.operator!=='string'||s.operator.trim().length<2||s.operator.length>50)e.operator='Имя от 2 до 50 символов';
    if(!/^#[a-f0-9]{6}$/i.test(s.accent))e.accent='Выберите цвет оформления';
    if(!['KZT','RUB','USD'].includes(s.currency))e.currency='Выберите валюту';
    if(typeof s.compact!=='boolean')e.compact='Укажите режим таблиц';return e;
  }
  saveSettings(s){const errors=this.validateSettings(s);if(!Object.keys(errors).length){this.state.settings={...s};this.state.commit('save.settings');}return errors;}
  saveNavigation(items) {
    if(items.length!==this.state.nav.length||new Set(items.map(x=>x.key)).size!==this.state.nav.length||items.some(x=>!this.state.nav.some(n=>n.key===x.key)))return 'Список разделов изменился. Откройте настройки повторно.';
    if(items.some(x=>typeof x.label!=='string'||x.label.trim().length<2||x.label.length>40))return 'Название раздела должно содержать 2–40 символов';
    if(new Set(items.map(x=>x.label.trim().toLowerCase())).size!==items.length)return 'Названия разделов не должны повторяться';
    this.state.nav=items.map(x=>({key:x.key,label:x.label.trim(),visible:['settings','navigation'].includes(x.key)?true:!!x.visible}));this.state.commit('save.navigation');return '';
  }
  addSection(label,description='') {
    label=label.trim();if(label.length<2||label.length>40)return 'Название раздела от 2 до 40 символов';
    if(description.length>300)return 'Описание до 300 символов';
    if(this.state.nav.some(x=>x.label.toLowerCase()===label.toLowerCase()))return 'Раздел с таким названием уже есть';
    if(this.state.customSections.length>=50)return 'Максимум 50 собственных разделов';
    const key='custom-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
    this.state.customSections.push({key,description,records:[]});this.state.nav.push({key,label,visible:true});this.state.commit('add.section');return '';
  }
  deleteSection(key) {
    if(!this.state.customSections.some(s=>s.key===key))return 'Удалять можно только собственные разделы';
    this.state.customSections=this.state.customSections.filter(s=>s.key!==key);this.state.nav=this.state.nav.filter(s=>s.key!==key);this.state.commit('delete.section');return '';
  }
  saveSectionDescription(key, description) {
    const section=this.state.customSections.find(item=>item.key===key);
    if(!section)return {sectionDescription:'Раздел не найден'};
    if(typeof description!=='string'||description.length>300)return {sectionDescription:'Не более 300 символов'};
    section.description=description;
    this.state.commit('section.description.saved');
    return {};
  }
  validateCustomRecord(r) {
    const e={};if(typeof r.name!=='string'||r.name.trim().length<2||r.name.length>100)e.name='Название от 2 до 100 символов';
    if(typeof r.notes!=='string'||r.notes.length>1000)e.notes='Примечание до 1000 символов';
    if(!Number.isInteger(r.quantity)||r.quantity<0||r.quantity>100000)e.quantity='Целое число от 0 до 100 000';
    if(typeof r.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date)e.date='Укажите корректную дату';return e;
  }
  saveCustomRecord(key,r,id) {
    const s=this.state.customSections.find(x=>x.key===key);if(!s)return {name:'Раздел не найден'};
    const errors=this.validateCustomRecord(r);if(Object.keys(errors).length)return errors;
    if(id){const i=s.records.findIndex(x=>x.id===id);if(i<0)return {name:'Запись не найдена'};s.records[i]={...r,id};}
    else s.records.push({...r,id:nextId(s.records)});this.state.commit('save.custom.record');return {};
  }
  deleteCustomRecord(key,id){const s=this.state.customSections.find(x=>x.key===key);if(!s)return false;const i=s.records.findIndex(x=>x.id===id);if(i<0)return false;s.records.splice(i,1);this.state.commit('delete.custom.record');return true;}
}
