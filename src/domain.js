/** @typedef {{id:number, name:string, sku:string, quantity:number, minStock:number, price:number, supplierId:number}} Product */
/** @typedef {{id:number,name:string,email:string,phone:string,city:string}} Supplier */
/** @typedef {{id:number,productId:number,type:'receipt'|'issue',quantity:number,date:string,note:string,productName:string}} Movement */
/** @typedef {{id:number,name:string,quantity:number,date:string,notes:string}} CustomRecord */

export const nextId = rows => rows.reduce((highest,row)=>Math.max(highest,row.id),0)+1;
export const signedQuantity = movement => movement.type === 'receipt' ? movement.quantity : -movement.quantity;
