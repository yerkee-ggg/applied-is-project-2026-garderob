/** Session event sink. No product or contact details are recorded. */
export class EventJournal {
  #events = [];
  constructor(clock=()=>new Date()) { this.clock=clock; }
  record(type,ok) {
    this.#events.unshift({type,ok,at:this.clock().toISOString()});
    if(this.#events.length>200)this.#events.length=200;
  }
  recent(limit=20) { return structuredClone(this.#events.slice(0,limit)); }
}
