import { DatabaseSync } from "node:sqlite";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { handle, Rejected } from "./app/api/logic.mjs";
import { createDemo } from "./scripts/vite/kora-demo.mjs";
import { discover, schedule as matchSchedule, availableFor } from "./app/matches.mjs";
const sql = new DatabaseSync(":memory:");
for (let f of readdirSync("drizzle").filter((f) => f.endsWith(".sql")))
  sql.exec(readFileSync("drizzle/" + f, "utf8"));
const db = {
  prepare(q) {
    let s = sql.prepare(q);
    return {
      bind(...a) {
        return {
          first: () => s.get(...a),
          all: () => ({ results: s.all(...a) }),
          run: () => ({ meta: s.run(...a) }),
        };
      },
    };
  },
  batch: (ops) => ops.map((op) => op.run()),
};
let now = Date.now(),
  call = (i, b) => handle(db, "user" + i, i === 0, b, now, true),
  no = (i, b) => assert.rejects(call(i, b), Rejected);
const create = {
    action: "create",
    start: now + 7200000,
    venue: 2,
    size: 5,
    fee: 40,
    confirmed: true,
    level: 1,
  },
  reg = {
    action: "register",
    name: "Sam Test",
    terms: "2026-12-17.3",
    adult: true,
    level: 1,
  },
  join = { action: "join", game: 1 };
await no(1, create);
await no(1, { ...reg, adult: false });
const proof = {
  action: "approve",
  verified: true,
  document: "MA-CNIE",
  until: now + 300 * 86400000,
};
await no(0, create);
await call(0, reg);
let owner = (await call(0)).p;
await no(0, create);
await no(0, { ...proof, target: owner.id, code: owner.code });
await call(50, reg);
const checker = (await call(50)).p;
await no(0, {
  ...proof,
  document: "other",
  target: checker.id,
  code: checker.code,
});
await no(0, {
  ...proof,
  until: now - 1,
  target: checker.id,
  code: checker.code,
});
await call(0, {
  ...proof,
  until: now + 60000,
  target: checker.id,
  code: checker.code,
});
await no(50, { ...create, action: "request" });
await call(0, { ...proof, target: checker.id, code: checker.code });
await no(50, { ...proof, target: owner.id, code: owner.code });
await call(0, { action: "delegate", target: checker.id });
assert.equal((await call(50)).assignment.id, owner.id);
await call(50, { ...proof, target: owner.id, code: owner.code });
assert.equal((await call(0)).verified, true);
await no(0, {...create,venue:0});
await no(0, {...create,venue:1});
await no(0, {...create,venue:6});
await call(0, create);
await no(0, create);
await call(0, { ...create, venue: 3 });
await call(51, reg);
let exp = (await call(51)).p;
await call(0, { ...proof, until: now + 60000, target: exp.id, code: exp.code });
await no(51, join);
await no(51, { ...proof, target: exp.id, code: exp.code });
for (let i = 1; i <= 12; i++) {
  await call(i, { ...reg, level: i === 12 ? 0 : 1 });
  await no(i, join);
  await no(i, { ...create, action: "request", start: now + 9999999 });
  let p = (await call(i)).p;
  await no(0, { action: "approve", target: p.id, code: "bad" });
  await call(0, {
    ...proof,
    verified: true,
    target: p.id,
    code: p.code,
  });
  if (i <= 10) await call(i, join);
}
await no(11, join);
await no(1, join);
await no(1, { ...join, game: 2 });
await no(12, { ...join, game: 2 });
let roster = (await call(1)).games[0].squad;
assert.ok(!discover((await call(11)).games,now).some(g=>g.id===1));
const slots = [
  {id:1, start:10, mine:1, finished:15},
  {id:2, start:20, mine:1, finished:25},
  {id:3, start:50, mine:1, cancel:1},
  {id:4, start:40, mine:1},
  {id:5, start:60, total:9, size:5, level:1},
];
assert.deepEqual(matchSchedule(slots,30,4).map(g=>g.id),[4,3,2,1]);
assert.deepEqual(discover(slots,30).map(g=>g.id),[5]);
assert.equal(availableFor(slots[4],{cnieUntil:3600059},1),false);
assert.equal(availableFor(slots[4],{cnieUntil:3600060},1),true);
assert.equal(roster.filter((s) => s.team === 1).length, 5);
assert.equal((await call(11)).games[0].squad.length, 0);
await no(15, { ...reg, name: "Anon" });
await no(15, { ...reg, terms: null });
const message = { action: "chat", game: 1, body: "See you on the pitch" };
await no(11, message);
await no(1, { ...message, body: "0600000000" });
await call(1, message);
assert.equal((await call(2)).games[0].chat.length, 0);
assert.equal((await call(0)).moderation.length, 1);
await no(2, { action: "moderate", target: 1, allow: true });
await call(0, { action: "moderate", target: 1, allow: true });
assert.equal((await call(2)).games[0].chat[0].name, "Sam T.");
assert.equal((await call(11)).games[0].chat.length, 0);
await call(2, { action: "chat", game: 1, quick: 1 });
await no(2, message);
const request = { ...create, action: "request", start: now + 20 * 3600000 };
await no(1, request);
await no(11, { ...request, start: create.start });
await call(11, request);
await no(11, request);
let lobby = (await call(11)).games.find((g) => g.mine);
assert.equal(lobby.pending, 1);
assert.equal(lobby.creator, true);
const getPass={action:"issuePass",game:lobby.id};
await no(2,getPass);
const expiredPass=await call(11,getPass);
await assert.rejects(handle(db,"user0",true,{action:"scanPass",token:expiredPass.token},now+120000),Rejected);
const pendingPass=await call(11,getPass);
assert.ok(!JSON.stringify(await call(0)).includes(pendingPass.token));
const receipt=await call(0,{action:"scanPass",token:pendingPass.token});
assert.equal(receipt.pending,1);
assert.equal(receipt.id,lobby.id);
assert.equal((await call(11)).games.find(g=>g.id===lobby.id).pending,1);
await no(11, { action: "confirm", game: lobby.id, confirmed: true });
await call(0, { action: "confirm", game: lobby.id, confirmed: true });
let rate = { action: "rate", target: 1, game: 1, scores: [4, 5, 4, 4, 5, 4] },
  score = { action: "score", game: 1, purple: 2, green: 1 };
await no(2, rate);
await no(1, score);
now += 11000000;
await no(2, rate);
for (let target = 1; target <= 8; target++)
  await call(0, { action: "present", target });
await no(1, score);
await no(1, request);
await call(0, { action: "finish", game: 1 });
await no(1, rate);
await no(2, rate);
await no(9, score);
await no(3, { ...rate, scores: [6, 1, 1, 1, 1, 1] });
for (let i of [3, 5, 7]) {
  await no(i, {...rate,comment:"https://example.org"});
  await call(i, {...rate,comment:"Great passing"});
  assert.equal((await call(1)).feedback[0],"Great passing");
  assert.deepEqual((await call(i)).feedback,[]);
  await no(i, rate);
  assert.equal((await call(1)).ready, i === 7);
}
assert.equal((await call(1)).tier, 2);
assert.equal((await call(1)).rankings.played.length,0);
await call(1,{action:"ranking",show:true});
await call(9,{action:"ranking",show:true});
const ranked = await call(1);
assert.equal(ranked.rankings.played.length,1);
assert.equal(ranked.rankings.played[0].played,1);
assert.equal(ranked.rankings.points[0].points,ranked.rating);
assert.equal(ranked.rankings.points[0].name,"Sam T.");
await call(1,{action:"ranking",show:false});
assert.equal((await call(2)).rankings.points.length,0);
const teamCreate = {action:"teamCreate",name:"Atlas FC"};
await no(51,teamCreate);
await no(99,teamCreate);
assert.deepEqual((await call(51)).games,[]);
assert.equal((await call(51)).rankings,undefined);
await call(1,teamCreate);
await no(1,teamCreate);
const first = (await call(1)).team.invite;
await call(1,{action:"teamRotate"});
await no(2,{action:"teamJoin",invite:first});
const invite = (await call(1)).team.invite;
await call(2,{action:"teamJoin",invite});
const mate = await call(2);
assert.equal(mate.team.invite,undefined);
assert.equal(mate.team.members.length,2);
await no(2,{action:"teamRotate"});
await no(2,{action:"teamRemove",target:ranked.p.id});
await no(2,teamCreate);
await call(1,{action:"teamRemove",target:mate.p.id});
assert.equal((await call(2)).team,null);
await call(2,{action:"teamJoin",invite});
await call(1,{action:"teamLeave",teamId:ranked.p.id});
assert.equal((await call(2)).team,null);
await call(5,teamCreate);
await call(2,{action:"teamJoin",invite:(await call(5)).team.invite});
await call(1, score);
await no(1, score);
assert.equal((await call(9)).career.played, 0);
assert.equal((await call(1)).career.reviewers, 3);
for (const i of [2,3,4]) await call(i, score);
assert.equal((await call(1)).career.settled, 0);
await call(6, {...score, green: 3});
await call(5, score);
assert.equal((await call(1)).career.wins, 1);
assert.equal((await call(2)).career.losses, 1);
sql.exec("SAVEPOINT tie; UPDATE results SET green=purple WHERE game=1");
assert.equal((await call(1)).career.draws, 1);
sql.exec("ROLLBACK TO tie; RELEASE tie");
await no(1, request);
for (let target of [3, 5, 7]) await call(1, { ...rate, target });
assert.ok(!(await call(1)).due);
await call(1, { ...request, venue: 3 });
assert.ok((await call(1)).due);
await call(1, { action: "report", game: 1, target: 3, reason: 1 });
assert.equal((await call(0)).reports.length, 1);
await call(0, { action: "block", target: (await call(3)).p.id });
assert.equal((await call(1)).ready, false);
await call(5, { action: "erase" });
assert.ok(!(await call(5)).p);
assert.equal((await call(2)).team,null);

assert.equal((await call(0)).stats.seats, 7);
now += 301 * 86400000;
assert.equal((await call(0)).verified, false);
await no(0,{action:"finish",game:1});
assert.deepEqual((await call(0)).games,[]);
await no(0, { ...create, start: now + 7200000 });
await no(6, { ...request, start: now + 7200000 });

// End-to-end remote CIN review, including consent, eligibility and the time window.
await call(60, reg);
const remote = (await call(60)).p;
const ask = {action:"videoRequest",consent:true};
const schedule = {action:"videoSchedule",target:remote.id,meet:"abc-defg-hij",start:now+60000};
await assert.rejects(handle(db,"user60",false,ask,now),Rejected);
await no(60,{action:"videoRequest"});
await no(0,schedule);
await call(60,ask);
await no(60,schedule);
await no(7,schedule);
await no(0,{...schedule,meet:"https://example.org"});
await call(0,schedule);
await no(0,schedule);
const scheduled = (await call(60)).p;
assert.equal(scheduled.meetCode,schedule.meet);
assert.equal((await call(0)).queue.find(u=>u.id===remote.id).meetCode,schedule.meet);
assert.equal((await call(7)).p.meetCode,null);
const online = {...proof,method:"video",target:remote.id,code:scheduled.code,until:now+86400000};
await no(0,online);
now+=60000;
await no(0,{...online,method:"person"});
await no(0,{...online,code:remote.code});
await no(60,online);
await call(0,online);
assert.equal((await call(60)).verified,true);
assert.equal((await call(60)).p.meetCode,null);
assert.equal((await call(60)).p.checkMethod,"video");
await no(0,online);
await call(61,reg);
const other=(await call(61)).p;
await call(61,ask);
await call(0,{...schedule,start:now,target:other.id});
const stale={...online,target:other.id,code:(await call(61)).p.code};
now+=1800000;
await no(0,stale);
assert.equal((await call(61)).p.meetCode,null);
await call(61,ask);
await call(61,{action:"videoCancel"});
await no(0,{...schedule,start:now,target:other.id});
// Owner verification still requires a separately verified adult.
await call(62,reg);
const delegate=(await call(62)).p;
await call(0,{...proof,target:delegate.id,code:delegate.code,until:now+86400000});
await no(0,ask);
await call(0,{action:"delegate",target:delegate.id});
await call(0,ask);
assert.ok((await call(62)).assignment.videoRequested);
await no(0,{...schedule,target:owner.id,start:now});
await call(62,{...schedule,target:owner.id,start:now});
const ownerVideo=(await call(0)).p;
assert.equal((await call(62)).assignment.meetCode,ownerVideo.meetCode);
await call(62,{...online,target:owner.id,code:ownerVideo.code});
assert.ok((await call(0)).verified);
console.log("Passed Nador venue validation and online CNIE review");
const demo = await createDemo();
try {
  assert.equal((await demo.run(0)).admin, true);
  assert.equal((await demo.run(0)).verified, true);
  assert.equal((await demo.run(1)).admin, false);
  assert.equal((await demo.run(11)).verified, false);
  const event = {...create, start:Date.now()+7200000};
  await assert.rejects(demo.run(1,event),Rejected);
  await demo.run(0,event);
  const issue = {action:"issuePass",game:1};
  const scan = token => ({action:"scanPass",token});
  await assert.rejects(demo.run(1,issue),Rejected);
  const original = await demo.run(0,issue);
  await assert.rejects(demo.run(0,scan(original.token)),Rejected);
  const replacement = await demo.run(0,issue);
  await demo.run(0,{action:"assignChecker",game:1,target:(await demo.run(2)).p.id});
  assert.equal((await demo.run(2)).canScan,true);
  await assert.rejects(demo.run(2,scan(original.token)),Rejected);
  await assert.rejects(demo.run(3,scan(replacement.token)),Rejected);
  assert.equal((await demo.run(2,scan(replacement.token))).name,"Admin Demo");
  await assert.rejects(demo.run(2,scan(replacement.token)),Rejected);
  await demo.run(1,join);
  await demo.run(0,teamCreate);
  await demo.run(1,{action:"teamJoin",invite:(await demo.run(0)).team.invite});
  assert.equal((await demo.run(0)).team.members.length,2);
  assert.equal((await demo.run(1)).games[0].total,1);
  assert.equal((await demo.run(0)).games.length,1);
  const revoked=await demo.run(0,issue);
  await demo.run(0,{action:"assignChecker",game:1,target:null});
  await assert.rejects(demo.run(2,scan(revoked.token)),Rejected);
  await demo.run(0,{action:"assignChecker",game:1,target:(await demo.run(2)).p.id});
  await demo.run(0,{action:"cancel",game:1});
  const profileEdit = {action:"profile",position:8,bio:"Left footed",name:"Changed Name"};
  await assert.rejects(demo.run(2,{...profileEdit,position:11}),Rejected);
  await demo.run(2,profileEdit);
  assert.equal((await demo.run(2)).p.name,"Bilal Demo");
  await demo.run(2,{...event,action:"request",visibility:0});
  const hidden=(await demo.run(2)).games.find(g=>g.mine);
  assert.match(hidden.code,/^[A-F0-9]{8}$/);
  assert.equal(hidden.squad[0].position,8);
  assert.ok(!(await demo.run(3)).games.some(g=>g.id===hidden.id));
  await assert.rejects(demo.run(3,{...join,game:hidden.id}),Rejected);
  const enter={action:"joinCode",code:hidden.code.toLowerCase(),position:0};
  await assert.rejects(demo.run(3,{...enter,code:"bad"}),Rejected);
  await assert.rejects(demo.run(11,enter),Rejected);
  const preview=await demo.run(3,{...enter,action:"previewCode"});
  assert.equal(preview.fee,event.fee);
  assert.equal(preview.code,undefined);
  assert.ok(!(await demo.run(3)).games.some(g=>g.id===hidden.id));
  await demo.run(3,enter);
  const joined=(await demo.run(3)).games.find(g=>g.mine);
  assert.equal(joined.code,undefined);
  assert.ok(joined.squad.some(s=>s.bio==="Left footed"));
  assert.ok(joined.squad.some(s=>s.position===0));
  await assert.rejects(demo.run(2,scan(revoked.token)),Rejected);
} finally {
  demo.close();
}
console.log("Passed developer mode roles, teams and matches");
console.log(
  "Passed CNIE checks including owner, expiry, membership, requests, chat, ratings, attendance metrics and deletion",
);
import { budget, maintain, record, readAction, RequestError } from "./app/api/controls.mjs";
const post = body => new Request("https://example.invalid/api", {
  method:"POST",body,headers:{"content-type":"application/json","x-kora":"1",origin:"https://example.invalid"}
});
assert.deepEqual(await readAction(post(JSON.stringify({action:"join",game:1}))),{action:"join",game:1});
await assert.rejects(readAction(post("")),RequestError);
await assert.rejects(readAction(post("x".repeat(2049))),e=>e.status===413);
const minute=60000,day=86400000;
const start=Math.floor(now/minute)*minute;
for(let n=1;n<=21;n++){
  const ticket=await budget(db,"fixture","scanPass",start);
  assert.equal(ticket.allowed,n<=20);
  assert.equal(ticket.alert,n===21);
}
assert.equal((await budget(db,"fixture","scanPass",start+minute)).allowed,true);
assert.equal((await budget(db,"different","scanPass",start)).allowed,true);
await record(db,"approve","ok",start);
await record(db,"scanPass","ok",start);
await record(db,"chat","ok",start);
const events=()=>sql.prepare("SELECT operation FROM operationEvents ORDER BY operation").all().map(e=>e.operation);
assert.deepEqual(events(),["approve","scanPass"]);
await maintain(db,start+15*day);
assert.deepEqual(events(),["approve"]);
await maintain(db,start+31*day);
assert.deepEqual(events(),[]);
console.log("Passed request, budget and event retention tests");
