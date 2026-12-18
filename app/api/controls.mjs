import { limits } from "../limits.mjs";
﻿const day = 86400000;
const actions = new Set([
  "register","profile","joinCode","previewCode","videoRequest","videoCancel","videoSchedule","assignChecker","issuePass",
  "scanPass","teamCreate","teamJoin","teamLeave","teamRemove","teamRotate","ranking",
  "delegate","create","approve","block","resolve","erase","moderate","confirm",
  "cancel","present","finish","request","join","leave","chat","score","report","rate",
]);
const decisions = new Set(["delegate","approve","block","resolve","moderate","confirm",
  "assignChecker","videoSchedule","finish","present","cancel"]);
const monitored = new Set([...decisions,"erase","scanPass","report"]);
const sensitive = new Set(["approve","videoRequest","issuePass","scanPass","teamJoin","joinCode","previewCode"]);

export class RequestError extends Error {
  constructor(status) { super("invalid"); this.status = status; }
}

export async function readAction(request) {
  const { headers } = request;
  const origin = headers.get("origin");
  const site = headers.get("sec-fetch-site");
  if ((origin && origin !== new URL(request.url).origin) ||
      (site && site !== "same-origin") || headers.get("x-kora") !== "1")
    throw new RequestError(403);
  if (headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json")
    throw new RequestError(415);
  if (!request.body) throw new RequestError(400);
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8",{fatal:true});
  let size = 0, raw = "";
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limits.requestBytes) {
        await reader.cancel();
        throw new RequestError(413);
      }
      raw += decoder.decode(value,{stream:true});
    }
    const body = JSON.parse(raw + decoder.decode());
    if (!actions.has(body?.action)) throw new RequestError(400);
    return body;
  } catch (error) {
    throw error instanceof RequestError ? error : new RequestError(400);
  } finally { reader.releaseLock(); }
}

// Short-lived fixed windows shared across Worker instances.
export async function budget(db,uid,action,now) {
  const minute = Math.floor(now/60000);
  const group = sensitive.has(action) ? "review" : action ? "write" : "read";
  const limit = {read:90,write:60,review:20}[group];
  const bytes = new TextEncoder().encode(JSON.stringify([minute,group,uid]));
  const digest = await crypto.subtle.digest("SHA-256",bytes);
  const key = Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join("");
  const result = await db.prepare(`INSERT INTO requestBudgets(bucket,count,expires) VALUES(?,1,?)
    ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<=? RETURNING count`)
    .bind(key,(minute+1)*60000,limit).first();
  return {allowed: !!result && result.count<=limit, first:result?.count===1,
    alert:result?.count===limit+1, retry:60-Math.floor(now/1000)%60};
}

export async function maintain(db,now) {
  const stmt=(query,...args)=>db.prepare(query).bind(...args);
  const lease = await stmt(`INSERT INTO requestBudgets VALUES('maintenance',1,?)
    ON CONFLICT(bucket) DO UPDATE SET expires=excluded.expires WHERE expires<=?`,
    now+300000,now).run();
  if (!lease.meta.changes) return;
  await db.batch([
    stmt("DELETE FROM requestBudgets WHERE expires<=?",now),
    stmt("DELETE FROM operationEvents WHERE expires<=?",now),
    stmt("DELETE FROM lobbyPasses WHERE expires<=?",now),
    stmt("DELETE FROM messages WHERE sent<=?",now-30*day),
    stmt(`UPDATE players SET videoRequested=NULL,videoHost=NULL,videoAt=NULL,meetCode=NULL
      WHERE videoRequested IS NOT NULL AND (videoAt<=? OR (videoAt IS NULL AND videoRequested<=?))`,
      now-1800000,now-7*day),
  ]);
}

// No request text, user identifiers, names, links, or codes enter the event store.
export async function record(db,action,outcome,now) {
  if (!["ok","rejected","limited","error"].includes(outcome)) return;
  if (!monitored.has(action) && !["limited","error"].includes(outcome)) return;
  const operation = actions.has(action) ? action : "service";
  const id = crypto.randomUUID();
  const expires = now+(decisions.has(operation)?30:14)*day;
  try {
    await db.prepare("INSERT INTO operationEvents(id,occurred,operation,outcome,expires) VALUES(?,?,?,?,?)")
      .bind(id,now,operation,outcome,expires).run();
    if (outcome==="error" || outcome==="limited" || ["delegate","assignChecker","block"].includes(operation))
      console.warn(JSON.stringify({id,operation,outcome,now}));
  } catch { console.error("KORA_EVENT_WRITE_FAILED"); }
}
