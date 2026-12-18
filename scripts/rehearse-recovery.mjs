import assert from "node:assert/strict";
import { DatabaseSync, backup } from "node:sqlite";
import { mkdtempSync, readFileSync, readdirSync, unlinkSync, rmdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { handle } from "../app/api/logic.mjs";
import { maintain } from "../app/api/controls.mjs";

const dir = mkdtempSync(join(tmpdir(),"kora-rehearsal-"));
const snapshot = join(dir,"fictional.sqlite");
const source = new DatabaseSync(":memory:");
let restored;
function adapter(db) {
  return {
    prepare(query) {
      const s = db.prepare(query);
      return {bind:(...args)=>({
        first:()=>s.get(...args),
        all:()=>({results:s.all(...args)}),
        run:()=>({meta:s.run(...args)}),
      })};
    },
    batch(ops) {
      db.exec("BEGIN");
      try {
        const rows=ops.map(op=>op.run());
        db.exec("COMMIT");
        return rows;
      } catch (error) { db.exec("ROLLBACK"); throw error; }
    },
  };
}

try {
  for (const file of readdirSync("drizzle").filter(f=>f.endsWith(".sql")).sort())
    source.exec(readFileSync(join("drizzle",file),"utf8"));
  const before=adapter(source);
  const now=Date.now();
  const version=(await handle(before,"fixture",false)).version;
  for (const uid of ["one","two","three"])
    await handle(before,uid,false,{action:"register",name:"Sample Player",adult:true,level:1,terms:version},now);
  source.exec(`
    UPDATE players SET status=1,checked=1,checkedBy=2,cnieUntil=${now+86400000} WHERE id=1;
    INSERT INTO games(host,venue,start,fee,level,size) VALUES(1,2,${now+7200000},25,1,5);
    INSERT INTO spots(game,player,rating) VALUES(1,1,67),(1,3,67);
    INSERT INTO messages(game,author,sent,body,status) VALUES(1,3,${now},'fixture',0);
    INSERT INTO reports(game,author,target,reason) VALUES(1,1,2,1);
    INSERT INTO lobbyPasses VALUES(1,'fictional',${now-1});
    UPDATE players SET videoRequested=1,videoAt=1,meetCode='fictional' WHERE id=2;
  `);
  await backup(source,snapshot);
  const deletion={action:"erase"};
  await handle(before,"three",false,deletion,now);
  source.exec("UPDATE games SET cancel=1");
  const started=performance.now();
  restored=new DatabaseSync(snapshot);
  const after=adapter(restored);
  assert.equal(restored.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
  await handle(after,"three",false,deletion,now);
  await maintain(after,now);
  const row=q=>restored.prepare(q).get();
  assert.equal(row("SELECT count(*) n FROM players").n,2);
  assert.equal(row("SELECT count(*) n FROM messages").n,0);
  assert.equal(row("SELECT count(*) n FROM reports WHERE closed=0").n,1);
  assert.equal(row("SELECT count(*) n FROM lobbyPasses").n,0);
  assert.equal(row("SELECT count(*) n FROM players WHERE meetCode IS NOT NULL").n,0);
  const player=await handle(after,"one",false,{},now);
  assert.equal(player.admin,false);
  assert.equal(player.verified,true);
  assert.equal(player.games[0].total,1);
  assert.equal(player.games[0].cancel,0);
  assert.equal((await handle(after,"two",false,{},now)).verified,false);
  console.log("Fictional SQLite restore and deletion replay passed in",Math.ceil(performance.now()-started),"ms");
} finally {
  restored?.close();
  source.close();
  for(const file of readdirSync(dir)) unlinkSync(join(dir,file));
  rmdirSync(dir);
}
