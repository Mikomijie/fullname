// Keeps a signed-in student's notes and progress in step between the browser and their account.
// Everything the app saves starts with "fm:". Nothing is forced: signed out, the app works as before.
export type Row = { k: string; v: string };
export type Db = {
  pull(): Promise<Row[] | null>; // null when it could not be reached
  push(rows: Row[]): Promise<boolean>;
};
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem" | "key" | "length">;

const PREFIX = "fm:";
const rank = (v: string | null) => (v === "done" ? 3 : v === "started" ? 2 : v ? 1 : 0);

export function makeSync(store: Store, db: Db, wait = 1500) {
  const dirty = new Set<string>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let quiet = false;

  const mine = () => {
    const keys: string[] = [];
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (k && k.startsWith(PREFIX)) keys.push(k);
    }
    return keys;
  };

  async function flush(): Promise<void> {
    clearTimeout(timer);
    const keys = [...dirty];
    dirty.clear();
    const rows = keys.flatMap((k) => { const v = store.getItem(k); return v === null ? [] : [{ k, v }]; });
    for (let i = 0; i < rows.length; i += 20) {
      if (!(await db.push(rows.slice(i, i + 20)))) rows.slice(i).forEach((r) => dirty.add(r.k));
    }
  }

  return {
    /** Call when the app has saved a key. */
    touch(k: string) {
      if (quiet || !k.startsWith(PREFIX)) return;
      dirty.add(k);
      clearTimeout(timer);
      timer = setTimeout(flush, wait);
    },
    flush,
    /** First meeting with the account: bring in what it holds, send up what only this browser holds. Returns how many keys were added here. */
    async start(): Promise<number> {
      const remote = await db.pull();
      if (!remote) return 0;
      const have = new Map(remote.map((r) => [r.k, r.v]));
      let added = 0;
      quiet = true;
      try {
        for (const [k, v] of have) {
          if (!k.startsWith(PREFIX)) continue;
          const local = store.getItem(k);
          if (local === null) { try { store.setItem(k, v); added++; } catch {} }
          else if (k.startsWith("fm:p:") && rank(v) > rank(local)) { try { store.setItem(k, v); added++; } catch {} }
        }
      } finally {
        quiet = false;
      }
      for (const k of mine()) {
        const local = store.getItem(k);
        if (local !== null && have.get(k) !== local && !(k.startsWith("fm:p:") && rank(have.get(k) ?? null) > rank(local))) dirty.add(k);
      }
      await flush();
      return added;
    },
    /** Removes everything this app saved in the browser, for a shared computer. */
    clearLocal() {
      for (const k of mine()) store.removeItem(k);
    },
  };
}
