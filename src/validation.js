import {
  categories,
  sizes,
  colors
} from './data.js';
import {
  today
} from './utils.js';
export function validateProduct(p, products, suppliers, id, dictionaries = {categories, sizes, colors}) {
  const e = {};
  if (!p.name.trim()) e.name = 'Введите название товара';
  else if (p.name.trim().length < 3 || p.name.length > 100) e.name = 'Название должно содержать от 3 до 100 символов';
  if (!/^CL-[A-Z0-9-]{3,16}$/.test(p.sku)) e.sku = 'Формат артикула: CL- и от 3 до 16 букв, цифр или дефисов';
  if (products.some(x => x.id !== id && x.sku.toUpperCase() === p.sku.toUpperCase())) e.sku = 'Такой артикул уже существует';
  if (!dictionaries.categories.includes(p.category)) e.category = 'Выберите категорию';
  if (!dictionaries.sizes.includes(p.size)) e.size = 'Выберите размер';
  if (!dictionaries.colors.includes(p.color)) e.color = 'Выберите цвет';
  if (!Number.isFinite(p.price) || p.price <= 0 || p.price > 10000000) e.price = 'Цена должна быть больше 0 и не более 10 000 000';
  for (const k of ['quantity', 'minStock'])
    if (!Number.isInteger(p[k]) || p[k] < 0 || p[k] > 100000) e[k] = 'Введите целое число от 0 до 100 000';
  if (!suppliers.some(s => s.id === p.supplierId)) e.supplierId = 'Выберите поставщика';
  if (!/^[A-C]-[1-9][0-9]?$/.test(p.location)) e.location = 'Укажите ячейку в формате A-1, B-2 или C-3';
  if (!p.date || !/^\d{4}-\d{2}-\d{2}$/.test(p.date) || !Number.isFinite(Date.parse(p.date)) || p.date > today()) e.date = 'Дата обязательна и не должна быть в будущем';
  if (p.description.length > 500) e.description = 'Не более 500 символов';
  return e;
}
export function validateSupplier(s, list, id) {
  const e = {};
  if (s.name.trim().length < 3 || s.name.length > 100) e.name = 'Название от 3 до 100 символов';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email)) e.email = 'Введите корректный email';
  if (list.some(x => x.id !== id && x.email.toLowerCase() === s.email.toLowerCase())) e.email = 'Этот email уже зарегистрирован';
  if (!/^\+7\s?\d[\d\s()-]{8,17}$/.test(s.phone) || s.phone.replace(/\D/g, '').length !== 11) e.phone = 'Номер должен начинаться с +7 и содержать 11 цифр';
  if (s.city.trim().length < 2 || s.city.length > 80) e.city = 'Город от 2 до 80 символов';
  return e;
}
export function validateMovement(m, p) {
  const e = {};
  if (!p) e.productId = 'Выберите товар';
  if (!['receipt', 'issue'].includes(m.type)) e.type = 'Выберите тип операции';
  if (!Number.isInteger(m.quantity) || m.quantity < 1 || m.quantity > 100000) e.quantity = 'Количество — целое число от 1 до 100 000';
  if (p && m.type === 'issue' && m.quantity > p.quantity) e.quantity = 'Недостаточно товара на складе';
  if (p && m.type === 'receipt' && p.quantity + m.quantity > 100000) e.quantity = 'Остаток не может превышать 100 000';
  if (!m.date || m.date > today()) e.date = 'Дата не должна быть в будущем';
  if (m.note.trim().length < 3 || m.note.length > 200) e.note = 'Основание операции от 3 до 200 символов';
  return e;
}
