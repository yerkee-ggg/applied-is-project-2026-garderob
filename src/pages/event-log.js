import {esc} from '../utils.js';
const labels={
  'save.product':'Сохранение товара','delete.product':'Удаление товара',
  'save.supplier':'Сохранение поставщика','delete.supplier':'Удаление поставщика',
  'save.movement':'Сохранение складской операции','delete.movement':'Отмена складской операции',
  'save.settings':'Сохранение настроек','backup.restore':'Импорт копии',
  'workspace.reset':'Сброс данных','repository.load.failed':'Ошибка загрузки',
  'repository.save.failed':'Ошибка сохранения','saveMovement.rejected':'Складская операция отклонена',
  'saveProduct.rejected':'Товар не сохранён','deleteSupplier.rejected':'Поставщик не удалён'
};
export function eventLog(events) {
  const rows=events.map(event=>`<tr><td>${esc(new Date(event.at).toLocaleString('ru-RU'))}</td><td>${esc(labels[event.type]??event.type)}</td><td>${event.ok?'Выполнено':'Отклонено / ошибка'}</td></tr>`).join('');
  return `<section class="panel"><h2>Журнал событий</h2><p class="muted">Последние 20 событий этой вкладки. После перезагрузки журнал начинается заново.</p>${rows?`<div class="table-wrap"><table><thead><tr><th>Время</th><th>Событие</th><th>Результат</th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p>Событий пока нет.</p>'}</section>`;
}
