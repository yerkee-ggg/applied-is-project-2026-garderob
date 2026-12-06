export const categories = ['Футболки', 'Рубашки', 'Джинсы', 'Платья', 'Куртки', 'Трикотаж'];
export const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
export const colors = ['Белый', 'Чёрный', 'Синий', 'Бежевый', 'Зелёный', 'Серый'];
export const suppliers = [{
  id: 1,
  name: 'Текстиль Алматы',
  email: 'orders@textile.example',
  phone: '+7 701 111 22 33',
  city: 'Алматы'
}, {
  id: 2,
  name: 'Urban Wear',
  email: 'sales@urban.example',
  phone: '+7 702 222 33 44',
  city: 'Астана'
}, {
  id: 3,
  name: 'Cotton Line',
  email: 'info@cotton.example',
  phone: '+7 705 333 44 55',
  city: 'Шымкент'
}];
export function seedProducts() {
  return Array.from({
    length: 36
  }, (_, i) => ({
    id: i + 1,
    sku: `CL-${String(i+1).padStart(4,'0')}`,
    name: ['Футболка базовая', 'Рубашка Oxford', 'Джинсы прямые', 'Платье миди', 'Куртка демисезонная', 'Джемпер хлопковый'][i % 6] + ` ${Math.floor(i/6)+1}`,
    category: categories[i % 6],
    size: sizes[Math.floor(i / 6)],
    color: colors[(i + Math.floor(i / 6)) % 6],
    price: [5900, 12900, 18900, 22900, 34900, 15900][i % 6],
    quantity: i % 9 === 0 ? 0 : (i * 7) % 34,
    minStock: 5,
    supplierId: i % 3 + 1,
    location: `${String.fromCharCode(65+i%3)}-${Math.floor(i/6)+1}`,
    date: '2026-10-20',
    active: true,
    description: 'Сезонная коллекция магазина. Учёт ведётся по отдельному размеру и цвету.'
  }));
}
export function seedMovements() {
  return [{
    id: 1,
    productId: 2,
    productName: 'Рубашка Oxford 1',
    type: 'receipt',
    quantity: 7,
    date: '2026-10-20',
    note: 'Начальное поступление — включено в исходные остатки'
  }];
}
