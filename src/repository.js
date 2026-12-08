import {storageKey} from './config.js';

/** @interface SnapshotRepository: load(): object|null; save(snapshot: object): void. */
export class MemoryRepository {
  #snapshot = null;
  load() { return structuredClone(this.#snapshot); }
  save(snapshot) { this.#snapshot = structuredClone(snapshot); }
}

export class BrowserRepository {
  constructor(storage) { this.storage = storage; }
  load() { const raw=this.storage.getItem(storageKey); return raw ? JSON.parse(raw) : null; }
  save(snapshot) { this.storage.setItem(storageKey,JSON.stringify(snapshot)); }
}

/** Synchronous adapter for the existing Store command contract. */
export class SqliteRepository {
  revision = null;
  request(method, body) {
    const xhr = new XMLHttpRequest();
    xhr.open(method, '/api/stock', false);
    if (body) xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.send(body ? JSON.stringify(body) : null);
    if(xhr.status===401)window.dispatchEvent(new Event('garderob-auth-required'));
    if (xhr.status !== 200) throw new Error('SQLite request failed: ' + xhr.status);
    return JSON.parse(xhr.responseText);
  }
  load() {
    const {revision,data}=this.request('GET');
    if (!Number.isInteger(revision) || !('version' in (data ?? {version:2}))) throw new Error('Invalid server reply');
    this.revision=revision;
    if (data !== null) return data;
    return new BrowserRepository(localStorage).load();
  }
  save(data) {
    if (this.revision === null) throw new Error('Database was not loaded');
    this.revision=this.request('PUT',{revision:this.revision,data}).revision;
  }
}
