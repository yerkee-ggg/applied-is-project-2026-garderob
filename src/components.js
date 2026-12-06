import {
  esc,
  stockState
} from './utils.js';
export const button = (label, action, kind = 'primary') => `<button class="${kind}" type="button" data-action="${esc(action)}">${esc(label)}</button>`;
export function field(label, name, type = 'text', value = '', options = []) {
  let input;
  if (type === 'select') input = `<select name="${name}" id="${name}"><option value="">Выберите…</option>${options.map(o=>{const v=typeof o==='object'?o.id:o,t=typeof o==='object'?o.name:o;return `<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(t)}</option>`;}).join('')}</select>`;
  else if (type === 'textarea') input = `<textarea id="${name}" name="${name}" rows="3">${esc(value)}</textarea>`;
  else if (type === 'checkbox') input = `<input id="${name}" name="${name}" type="checkbox" ${value?'checked':''}>`;
  else input = `<input id="${name}" name="${name}" type="${type}" value="${esc(value)}" ${type==='number'?'step="any"':''}>`;
  return `<div class="field"><label for="${name}">${esc(label)}</label>${input}<small id="error-${name}" class="error"></small></div>`;
}
export const table = (headers, rows, empty = 'Записи отсутствуют') => `<div class="table-wrap"><table><thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${headers.length}" class="empty">${esc(empty)}</td></tr>`}</tbody></table></div>`;
export const badge = p => `<span class="badge ${p.quantity<=p.minStock?'warn':'ok'}">${stockState(p)}</span>`;
export const stat = (name, value, detail) => `<article class="stat"><span>${esc(name)}</span><strong>${esc(value)}</strong><small>${esc(detail)}</small></article>`;
export function notify(message, type = 'success') {
  const box = document.createElement('div');
  box.className = `notice ${type}`;
  box.setAttribute('role', type === 'error' ? 'alert' : 'status');
  box.innerHTML = `<span>${esc(message)}</span><button aria-label="Закрыть уведомление">×</button>`;
  box.querySelector('button').onclick = () => box.remove();
  document.querySelector('#notifications').replaceChildren(box);
  setTimeout(() => box.remove(), 9000);
}
export function confirmDialog(title, text, onConfirm) {
  const d = document.querySelector('#modal');
  d.innerHTML = `<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="actions"><button id="dialog-cancel" class="secondary">Отмена</button><button id="dialog-confirm">Подтвердить</button></div>`;
  d.querySelector('#dialog-cancel').onclick = () => d.close();
  d.querySelector('#dialog-confirm').onclick = () => {
    d.close();
    onConfirm();
  };
  d.showModal();
}
export function showErrors(form, errors) {
  form.querySelectorAll('.error').forEach(x => x.textContent = '');
  form.querySelectorAll('[aria-invalid]').forEach(x => x.removeAttribute('aria-invalid'));
  for (const [key, value] of Object.entries(errors)) {
    const el = form.querySelector(`#error-${key}`);
    if (el) el.textContent = value;
    const input = form.elements[key];
    if (input) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', `error-${key}`);
    }
  }
  if (Object.keys(errors).length) {
    form.querySelector('[aria-invalid]')?.focus();
    notify('Исправьте отмеченные поля', 'error');
  }
  return Object.keys(errors).length === 0;
}
