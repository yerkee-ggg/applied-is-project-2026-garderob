export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
} [c]));
let currentCurrency = 'KZT';
export const setCurrency = currency => currentCurrency = currency;
export const money = n => new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: currentCurrency,
  maximumFractionDigits: 0
}).format(n);
export const today = () => new Date().toLocaleDateString('sv-SE');
export const stockState = p => p.quantity === 0 ? 'Нет в наличии' : p.quantity <= p.minStock ? 'Мало' : 'В наличии';
export function selectProducts(products, {
  query = '',
  category = '',
  size = '',
  stock = '',
  sort = 'name',
  direction = 'asc'
} = {}) {
  const q = query.trim().toLocaleLowerCase('ru');
  return products.filter(p => (!q || [p.name, p.sku, p.color].some(v => v.toLocaleLowerCase('ru').includes(q))) && (!category || p.category === category) && (!size || p.size === size) && (!stock || (stock === 'low' ? p.quantity <= p.minStock : p.quantity === 0))).sort((a, b) => {
    const x = a[sort],
      y = b[sort];
    return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), 'ru')) * (direction === 'asc' ? 1 : -1);
  });
}
