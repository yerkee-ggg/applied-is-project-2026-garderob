import test from 'node:test';
import assert from 'node:assert/strict';
import {buildStockReport} from '../src/print-report.js';

test('report includes all matching pages, computes totals and escapes user text',()=>{
 const products=Array.from({length:15},(_,i)=>({name:'<img onerror=alert(1)>',sku:`A${i}`,category:'Киім',size:'M',color:'Ақ',location:'A1',price:100,quantity:2,minStock:1}));
 const store={settings:{shop:'<script>bad</script>',operator:'Гулназ'},products};
 const html=buildStockReport(store,{query:'',page:2});
 assert.match(html,/Позиций: 15 · Единиц: 30/);
 assert.match(html,/A0<\/td>/);assert.match(html,/A14<\/td>/);
 assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));
 assert.match(html,/&lt;script&gt;/);
 const empty=buildStockReport(store,{query:'несуществующий'});
 assert.match(empty,/Позиций: 0 · Единиц: 0/);assert.match(empty,/Товары не найдены/);
});
