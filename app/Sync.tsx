"use client";
import { useEffect } from "react";
import { createClient } from "../lib/supabase/client";
import { makeSync } from "../lib/sync";

// The one place that is told when a student signs out: it sends what is left, then clears this browser.
export const account = { leave: async () => {} };

export default function Sync() {
  useEffect(() => {
    const sb = createClient();
    if (!sb) return;
    let sync: ReturnType<typeof makeSync> | null = null;
    let uid = "";

    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (k: string, v: string) {
      original.call(this, k, v);
      if (this === window.localStorage) sync?.touch(k);
    };

    async function enter(id: string) {
      if (id === uid) return;
      uid = id;
      sync = makeSync(window.localStorage, {
        async pull() {
          const { data, error } = await sb!.from("user_data").select("k,v").limit(2000);
          return error ? null : (data as { k: string; v: string }[]);
        },
        async push(rows) {
          const { error } = await sb!.from("user_data").upsert(rows.map((r) => ({ user_id: id, k: r.k, v: r.v, updated_at: new Date().toISOString() })), { onConflict: "user_id,k" });
          return !error;
        },
      });
      account.leave = async () => { await sync?.flush(); sync?.clearLocal(); };
      const added = await sync.start();
      // The screens read what is saved when they open, so show what just arrived.
      if (added > 0) window.location.reload();
    }

    sb.auth.getSession().then(({ data }) => { if (data.session) enter(data.session.user.id); });
    const { data: sub } = sb.auth.onAuthStateChange((_e, session) => {
      if (session) enter(session.user.id);
      else { uid = ""; sync = null; }
    });
    return () => { Storage.prototype.setItem = original; sub.subscription.unsubscribe(); };
  }, []);
  return null;
}
