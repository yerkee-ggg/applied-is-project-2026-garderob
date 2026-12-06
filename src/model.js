/** @typedef {{id:number,sku:string,name:string,category:string,size:string,color:string,price:number,quantity:number,minStock:number,supplierId:number,location:string,date:string,active:boolean,description:string}} Product */
export const productFields = ['sku', 'name', 'category', 'size', 'color', 'price', 'quantity', 'minStock', 'supplierId', 'location', 'date', 'active', 'description'];
export function normalizeProduct(form) {
  const p = Object.fromEntries(new FormData(form));
  // Пустое числовое поле не должно незаметно превращаться в допустимый ноль.
  for (const key of ['price', 'quantity', 'minStock', 'supplierId']) {
    p[key] = p[key] === '' ? NaN : Number(p[key]);
  }
  p.active = form.elements.active.checked;
  return p;
}
