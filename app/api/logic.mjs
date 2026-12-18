import { limits } from "../limits.mjs";
import { isNadorVenue } from "./venues.mjs";
const hour = 3600000,
  day = 24 * hour;
const valid = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
export class Rejected extends Error {}
function requireThat(ok, msg = "invalid") {
  if (!ok) throw new Rejected(msg);
}
function playerText(value = "", limit) {
  requireThat(typeof value === "string", "message");
  const text = value.trim().normalize("NFC").replace(/\s+/g, " ");
  requireThat(text.length <= limit && !/[\p{C}@<>]|https?:|www\.|\p{N}(?:[ .()-]*\p{N}){5}/iu.test(text), "message");
  return text;
}
export function balance(rows) {
  let teams = [[], []],
    totals = [0, 0];
  for (const s of rows
    .slice()
    .sort((a, b) => b.rating - a.rating || a.id - b.id)) {
    let i =
      teams[0].length === teams[1].length
        ? Number(totals[0] > totals[1])
        : Number(teams[0].length > teams[1].length);
    teams[i].push(s);
    totals[i] += s.rating;
  }
  return teams.flatMap((list, team) =>
    list.map(({ id, player, present }) => ({ id, player, present, team })),
  );
}
export async function handle(db, uid, admin, b = {}, now = Date.now(), videoEnabled = false) {
  const stmt = (sql, ...args) => db.prepare(sql).bind(...args),
    one = (...args) => stmt(...args).first(),
    all = async (...args) => (await stmt(...args).all()).results;
  async function write(...args) {
    let r = await stmt(...args).run();
    requireThat(r.meta.changes, "changed");
  }
  const version = "2026-12-17.3";
  const clearVideo = "videoRequested=NULL,videoAt=NULL,videoHost=NULL,meetCode=NULL";
  const newCode = () => crypto.randomUUID().slice(0, 8);
  let p = await one(
    "SELECT id,status,base,code,name,bio,preferredPosition,version,checked,cnieUntil,checkedBy,reviewer,teamId,ranked,videoRequested,videoAt,videoHost,meetCode,checkMethod FROM players WHERE uid=?",
    uid,
  );
  const {
    action,
    game: gameId,
    target,
    reason,
    level,
    size,
    start,
    venue,
    fee,
    scores,
    position,
    comment,
  } = b;
  let game = gameId;
  if (!videoEnabled) requireThat(!["videoRequest","videoSchedule"].includes(action) && !(action==="approve" && b.method==="video"));
  if (action === "register") {
    const name =
      typeof b.name === "string"
        ? b.name.trim().normalize("NFC").replace(/ +/g, " ")
        : "";
    const bio = playerText(b.bio, limits.profileBio);
    requireThat(b.position === undefined || valid(b.position, 0, 10), "invalid");
    const position = b.position ?? p?.preferredPosition ?? 10;
    requireThat(
      (!p || (p.status >= 0 && p.version !== version)) &&
        b.adult === true &&
        b.terms === version &&
        valid(level, 0, 2) &&
        name.length <= limits.playerName &&
        bio.length <= limits.profileBio &&
        /^[\p{L}][\p{L}\p{M}’'.-]*( [\p{L}][\p{L}\p{M}’'.-]*)+$/u.test(name),
      "identity",
    );
    const code = newCode();
    if (!p)
      await write(
        "INSERT OR IGNORE INTO players(uid,status,code,base,created,name,accepted,version,checked,bio,preferredPosition) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
        uid,
        0,
        code,
        [42, 67, 86][level],
        now,
        name,
        now,
        version,
        null,
        bio,
        position,
      );
    else
      await write(
        `UPDATE players SET name=?,bio=?,preferredPosition=?,status=?,accepted=?,version=?,checked=?,cnieUntil=NULL,checkedBy=NULL,reviewer=NULL,code=?,checkMethod=NULL,${clearVideo} WHERE id=? AND status>=0 AND coalesce(version,?)<>?`,
        name,
        bio,
        position,
        0,
        now,
        version,
        null,
        code,
        p.id,
        "",
        version,
      );
    return;
  }
  if (action === "profile") {
    requireThat(p && p.status === 1 && p.version === version && valid(position, 0, 10));
    const bio = playerText(b.bio, limits.profileBio);
    await write("UPDATE players SET bio=?,preferredPosition=? WHERE id=?", bio, position, p.id);
    return;
  }
  const verified = Boolean(
    p?.status === 1 &&
      p.checked &&
      p.checkedBy &&
      p.checkedBy !== p.id &&
      p.cnieUntil > now &&
      p.version === version,
  );
  if (p?.status < 0) admin = false;
  const videoWindow = 30 * 60000;
  const activeVideo = row => row.videoRequested && (
    row.videoAt ? row.videoAt + videoWindow > now : row.videoRequested + 7 * day > now
  );
  function visibleVideo(row, viewer) {
    if (!row) return row;
    if (!videoEnabled || !activeVideo(row)) {
      row.videoRequested = row.videoAt = row.videoHost = row.meetCode = null;
    } else if (row.id !== viewer && row.videoHost !== viewer) row.meetCode = null;
    return row;
  }
  if (!action && p?.videoRequested && !activeVideo(p)) {
    await stmt(`UPDATE players SET ${clearVideo}
      WHERE videoRequested IS NOT NULL AND (id=? OR reviewer=? OR ?=1)
        AND (videoAt<=? OR (videoAt IS NULL AND videoRequested<=?))`,
      p.id,p.id,+admin,now-videoWindow,now-7*day).run();
  }
  visibleVideo(p, p?.id);
  if (action === "videoRequest" || action === "videoCancel") {
    requireThat(p && p.status >= 0 && p.version === version && !verified);
    if (action === "videoRequest") {
      requireThat(!p.videoRequested && b.consent === true && (!admin || p.reviewer));
      await write("UPDATE players SET videoRequested=?,videoAt=NULL,videoHost=NULL,meetCode=NULL,code=? WHERE id=? AND code=?",now,newCode(),p.id,p.code);
    } else {
      await write(`UPDATE players SET ${clearVideo},code=? WHERE id=? AND code=?`,newCode(),p.id,p.code);
    }
    return;
  }
  if (action === "videoSchedule") {
    requireThat(p && p.version === version && (admin || verified) &&
      valid(target,1,1e9) && target !== p.id &&
      valid(b.start, now, now+7*day) &&
      (admin || p.cnieUntil > b.start + videoWindow) &&
      typeof b.meet === "string" && /^[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(b.meet));
    await write(`UPDATE players SET videoAt=?,meetCode=?,videoHost=?,code=?
      WHERE id=? AND status>=0 AND version=? AND videoRequested>? AND videoAt IS NULL
      AND ((?=1 AND reviewer IS NULL) OR reviewer=?)
      AND NOT EXISTS(SELECT 1 FROM players WHERE meetCode=? AND videoAt>?)`,
      b.start,b.meet,p.id,newCode(),target,version,now-7*day,+admin,p.id,b.meet,now-videoWindow);
    return;
  }
  const queue = !action && admin && p?.version === version
    ? await all("SELECT id,status,name,cnieUntil,version,videoRequested,videoAt,videoHost,meetCode FROM players WHERE status>=0 ORDER BY videoRequested DESC,status,id DESC")
    : [];
  queue.forEach(row => visibleVideo(row,p.id));
  if (!verified) {
    if (!action) {
      const profile = p && {id:p.id, name:p.name, status:p.status, version:p.version};
      if (profile && p.status >= 0 && p.version === version)
        Object.assign(profile,{code:p.code,reviewer:p.reviewer,videoRequested:p.videoRequested,
          videoAt:p.videoAt,meetCode:p.meetCode});
      return { admin, p:profile, verified, version, now, queue, games: [],videoEnabled };
    }
    requireThat(action === "erase" || (admin && ["delegate","approve"].includes(action)), "cnie");
  }
  const clearTeam = id => stmt(
    "UPDATE players SET teamId=NULL,teamName=NULL,invite=NULL WHERE teamId=? OR id=?", id, id);
  const eligible = "status=1 AND checked>0 AND checkedBy IS NOT NULL AND checkedBy<>id AND cnieUntil>? AND version=?";
  const liveLobby = "cancel=0 AND finished IS NULL AND start+3600000>? AND (coalesce(pending,0)=0 OR start>?)";
  if (action === "assignChecker") {
    requireThat(admin && valid(game,1,1e9) && (target === null || valid(target,1,1e9)));
    await write(`UPDATE games SET checker=? WHERE id=? AND ${liveLobby}
      AND (? IS NULL OR (host<>? AND EXISTS(SELECT 1 FROM players WHERE id=? AND ${eligible})))`,
      target,game,now,now,target,target,target,now,version);
    return;
  }
  if (action === "issuePass") {
    requireThat(valid(game,1,1e9));
    const token = crypto.randomUUID();
    const expires = now + 120000;
    await write(`INSERT OR REPLACE INTO lobbyPasses(game,token,expires)
      SELECT id,?,? FROM games WHERE id=? AND host=? AND ${liveLobby}
      AND (pending IS NULL OR EXISTS(SELECT 1 FROM spots WHERE game=games.id AND player=games.host))`,
      token,expires,game,p.id,now,now);
    return {token,expires};
  }
  if (action === "scanPass") {
    requireThat(typeof b.token === "string" && /^[a-f0-9-]{36}$/.test(b.token));
    const pass = await one(`DELETE FROM lobbyPasses WHERE token=? AND expires>? AND game IN
      (SELECT id FROM games WHERE host<>? AND (?=1 OR checker=?) AND ${liveLobby}
       AND host IN (SELECT id FROM players WHERE ${eligible})
       AND (pending IS NULL OR EXISTS(SELECT 1 FROM spots WHERE game=games.id AND player=games.host)))
      RETURNING game`,b.token,now,p.id,+admin,p.id,now,now,now,version);
    requireThat(pass,"invalid");
    return one("SELECT g.id,g.venue,g.start,g.pending,p.name FROM games g JOIN players p ON p.id=g.host WHERE g.id=?",pass.game);
  }
  const invite = () => crypto.randomUUID().replaceAll("-", "").slice(0,16);
  if (action === "teamCreate") {
    const name = typeof b.name === "string" ? b.name.trim().normalize("NFC") : "";
    requireThat(name.length <= limits.teamName && /^[\p{L}][\p{L}\p{M} 0-9-]{2,31}$/u.test(name) && !/\d{4}/.test(name), "team");
    await write("UPDATE players SET teamId=id,teamName=?,invite=? WHERE id=? AND teamId IS NULL", name, invite(), p.id);
    return;
  }
  if (action === "teamJoin") {
    requireThat(typeof b.invite === "string" && /^[a-f0-9]{16}$/i.test(b.invite), "invite");
    const r = await stmt(`UPDATE players SET teamId=(SELECT id FROM players WHERE invite=?)
      WHERE id=? AND teamId IS NULL AND EXISTS(SELECT 1 FROM players WHERE invite=? AND teamId=id AND ${eligible})`,
      b.invite.toLowerCase(), p.id, b.invite.toLowerCase(), now, version).run();
    requireThat(r.meta.changes, "invite");
    return;
  }
  if (action === "teamLeave") {
    requireThat(p.teamId && b.teamId === p.teamId);
    if (p.teamId === p.id) await clearTeam(p.id).run();
    else await write("UPDATE players SET teamId=NULL WHERE id=? AND teamId=?", p.id, p.teamId);
    return;
  }
  if (action === "teamRemove") {
    requireThat(p.teamId === p.id && valid(target,1,1e9) && target !== p.id);
    await write("UPDATE players SET teamId=NULL WHERE id=? AND teamId=?", target,p.id);
    return;
  }
  if (action === "teamRotate") {
    await write("UPDATE players SET invite=? WHERE id=? AND teamId=id", invite(),p.id);
    return;
  }
  if (action === "ranking") {
    requireThat(typeof b.show === "boolean");
    await write("UPDATE players SET ranked=? WHERE id=?", +b.show,p.id);
    return;
  }
  if (action === "delegate") {
    requireThat(
      admin &&
        p &&
        p.status >= 0 &&
        p.version === version &&
        valid(target, 1, 1e9) &&
        target !== p.id,
    );
    await write(
      "UPDATE players SET reviewer=?,videoRequested=NULL,videoAt=NULL,videoHost=NULL,meetCode=NULL WHERE id=? AND EXISTS(SELECT 1 FROM players WHERE id=? AND status=1 AND checkedBy IS NOT NULL AND cnieUntil>? AND version=?)",
      target,
      p.id,
      target,
      now,
      version,
    );
    return;
  }
  const byCode = action === "joinCode";
  if (byCode || action === "previewCode") {
    requireThat(verified && typeof b.code === "string" && /^[a-f0-9]{8}$/i.test(b.code), "invite");
    const match = await one("SELECT id,venue,start,fee,level,size,pending FROM games WHERE code=? AND visibility=0 AND cancel=0 AND start>?", b.code.toUpperCase(), now);
    requireThat(match, "invite");
    if (action === "previewCode") return match;
    game = match.id;
  }
  if (["create", "request", "join", "joinCode", "confirm"].includes(action)) {
    requireThat(verified, "cnie");
    const kickoff = ["join", "joinCode", "confirm"].includes(action)
      ? valid(game, 1, 1e9)
        ? (await one("SELECT start FROM games WHERE id=?", game))?.start
        : null
      : start;
    requireThat(
      Number.isSafeInteger(kickoff) && kickoff + hour <= p.cnieUntil,
      "cnie",
    );
  }
  if (action === "create") {
    requireThat(
      admin &&
        valid(start, now + hour, now + 90 * day) &&
        isNadorVenue(venue) &&
        valid(size, 5, 7) &&
        valid(level, 0, 2) &&
        valid(fee, 0, limits.price) &&
        (b.visibility === undefined || valid(b.visibility, 0, 1)) &&
        (position === undefined || valid(position, 0, 10)) &&
        b.confirmed === true,
    );
    const visibility = b.visibility === undefined ? 1 : b.visibility;
    const lobbyCode = visibility === 0 ? newCode().toUpperCase() : null;
    await write(
      "INSERT INTO games(host,venue,start,fee,level,size,visibility,code) SELECT ?,?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM games WHERE venue=? AND cancel=0 AND abs(start-?)<?)",
      p.id,
      venue,
      start,
      fee,
      level,
      size,
      visibility,
      lobbyCode,
      venue,
      start,
      hour,
    );
    return;
  }
  if (action === "approve" || action === "block") {
    requireThat(
      p &&
        p.status >= 0 &&
        p.version === version &&
        valid(target, 1, 1e9) &&
        target !== p.id,
    );
    if (action === "approve") {
      requireThat(
        (admin || verified) &&
          b.verified === true &&
          b.document === "MA-CNIE" &&
          valid(b.until, now + 1, now + 366 * day) &&
          typeof b.code === "string" &&
          /^[0-9a-f]{8}$/i.test(b.code),
        "cnie",
      );
      const video = b.method === "video";
      requireThat(video || !b.method || b.method === "person");
      await write(
        `UPDATE players SET status=1,checked=?,checkedBy=?,cnieUntil=?,reviewer=NULL,
         checkMethod=?,${clearVideo} WHERE id=? AND status>=0 AND code=? AND version=?
         AND name IS NOT NULL AND ((?=1 AND reviewer IS NULL) OR reviewer=?)
         AND ${!videoEnabled ? "1=1" : video ? "videoHost=? AND videoAt<=? AND videoAt>? AND meetCode IS NOT NULL"
            : "(videoRequested IS NULL OR (videoAt IS NULL AND videoRequested<=?) OR videoAt<=?)"}`,
        now,
        p.id,
        b.until,
        video ? "video" : "person",
        target,
        b.code.toLowerCase(),
        version,
        +admin,
        p.id,
        ...(!videoEnabled ? [] : video ? [p.id,now,now-videoWindow] : [now-7*day,now-videoWindow]),
      );
    } else {
      requireThat(admin);
      await db.batch([
        clearTeam(target),
        stmt("DELETE FROM lobbyPasses WHERE game IN (SELECT id FROM games WHERE host=?)",target),
        stmt("UPDATE games SET checker=NULL WHERE checker=?",target),
        stmt(`UPDATE players SET status=-1,${clearVideo} WHERE id=?`, target),
        stmt(`UPDATE players SET reviewer=NULL,${clearVideo} WHERE reviewer=? OR videoHost=?`,target,target),
        stmt("UPDATE games SET cancel=1 WHERE host=? AND pending=1", target),
        stmt(
          "DELETE FROM spots WHERE player=? AND game IN (SELECT id FROM games WHERE start>?)",
          target,
          now,
        ),
        stmt("DELETE FROM reviews WHERE author=?", target),
        stmt("UPDATE messages SET status=-1 WHERE author=?", target),
      ]);
    }
    return;
  }
  if (action === "resolve") {
    requireThat(admin && valid(target, 1, 1e9));
    await write("UPDATE reports SET closed=1 WHERE id=?", target);
    return;
  }
  if (action === "erase") {
    requireThat(p && p.status >= 0);
    if (await one("SELECT id FROM reports WHERE target=? AND closed=0", p.id))
      throw new Rejected("review");
    await db.batch([
      clearTeam(p.id),
      stmt("DELETE FROM lobbyPasses WHERE game IN (SELECT id FROM games WHERE host=?)",p.id),
      stmt("UPDATE games SET checker=NULL WHERE checker=?",p.id),
      stmt(`UPDATE players SET reviewer=NULL,${clearVideo} WHERE reviewer=? OR videoHost=?`,p.id,p.id),
      stmt("UPDATE games SET cancel=1 WHERE host=? AND pending=1", p.id),
      stmt("DELETE FROM messages WHERE author=?", p.id),
      stmt("DELETE FROM results WHERE player=?", p.id),
      stmt("DELETE FROM reviews WHERE recipient=? OR author=?", p.id, p.id),
      stmt("DELETE FROM spots WHERE player=?", p.id),
      stmt("DELETE FROM players WHERE id=? AND status>=0", p.id),
    ]);
    return;
  }
  if (action === "moderate") {
    requireThat(admin && valid(target, 1, 1e9) && typeof b.allow === "boolean");
    await write(
      "UPDATE messages SET status=? WHERE id=? AND status>=0 AND (status=0 OR ?=0) AND EXISTS(SELECT 1 FROM players WHERE id=messages.author AND status=1)",
      b.allow ? 1 : -1,
      target,
      +b.allow,
    );
    return;
  }
  if (action === "confirm") {
    requireThat(admin && b.confirmed === true && valid(game, 1, 1e9));
    await write(
      "UPDATE games SET pending=0 WHERE id=? AND pending=1 AND cancel=0 AND start>?",
      game,
      now,
    );
    return;
  }
  if (action === "cancel") {
    requireThat(valid(game, 1, 1e9) && (admin || verified));
    await write(
      "UPDATE games SET cancel=1 WHERE id=? AND finished IS NULL AND ( ?=1 OR (pending=1 AND host=? AND start>?))",
      game,
      +admin,
      p?.id || 0,
      now,
    );
    return;
  }
  if (action === "present") {
    requireThat(b.undo===undefined || typeof b.undo==="boolean");
    requireThat(admin && valid(target, 1, 1e9));
    await write(
      "UPDATE spots SET present=? WHERE id=? AND game IN(SELECT id FROM games WHERE start<=? AND finished IS NULL AND cancel=0 AND coalesce(pending,0)=0)",
      b.undo ? 0 : 1,
      target,
      now,
    );
    return;
  }
  if (action === "finish") {
    requireThat(admin && valid(game, 1, 1e9));
    const rows = await all("SELECT * FROM spots WHERE game=?", game);
    requireThat(rows.filter((s) => s.present).length >= 2, "attendance");
    const result = await db.batch([
      ...balance(rows).map((s) =>
        stmt(
          "UPDATE spots SET side=? WHERE id=? AND EXISTS(SELECT 1 FROM games WHERE id=? AND finished IS NULL AND start<=? AND cancel=0 AND coalesce(pending,0)=0)",
          s.team,
          s.id,
          game,
          now - hour,
        ),
      ),
      stmt(
        "UPDATE games SET finished=? WHERE id=? AND start<=? AND finished IS NULL AND cancel=0 AND coalesce(pending,0)=0",
        now,
        game,
        now - hour,
      ),
    ]);
    requireThat(result.at(-1).meta.changes);
    return;
  }
  let reviews = verified
    ? await all("SELECT author,scores,comment FROM reviews WHERE recipient=? ORDER BY id DESC", p.id)
    : [];
  let ready = new Set(reviews.map((r) => r.author)).size >= 3;
  let skills = Array(6).fill(p?.base || 0);
  if (ready)
    skills = skills.map((_, i) =>
      Math.round(
        reviews.reduce((sum, r) => sum + JSON.parse(r.scores)[i] * 20, 0) /
          reviews.length,
      ),
    );
  let rating = Math.round(skills.reduce((a, b) => a + b) / 6),
    tier = rating < 55 ? 0 : rating < 80 ? 1 : 2;
  // One open place per player, including matches still waiting for attendance.
  const outstanding = `SELECT g.id FROM spots s JOIN games g ON g.id=s.game WHERE s.player=? AND g.cancel=0 AND (coalesce(g.pending,0)=0 OR g.start>?) AND (g.finished IS NULL OR (s.present=1 AND (
 NOT EXISTS(SELECT 1 FROM results x WHERE x.game=g.id AND x.player=s.player) OR EXISTS(
 SELECT 1 FROM spots t JOIN players u ON u.id=t.player WHERE t.game=g.id AND t.player<>s.player AND u.status=1 AND t.present=1 AND t.side=s.side AND NOT EXISTS(SELECT 1 FROM reviews r WHERE r.game=g.id AND r.author=s.player AND r.recipient=t.player)))))`;
  const due = verified
    ? (await one(outstanding + " ORDER BY g.start LIMIT 1", p.id, now))?.id
    : null;
  if (action) {
    requireThat(verified);
    if (action === "request") {
      requireThat(!due, "due");
      requireThat(
        valid(start, now + hour, now + 90 * day) &&
          isNadorVenue(venue) &&
          valid(size, 5, 7) &&
          valid(fee, 0, limits.price) &&
          (b.visibility === undefined || valid(b.visibility, 0, 1)) &&
          (position === undefined || valid(position, 0, 10)),
      );
      const visibility = b.visibility === undefined ? 1 : b.visibility;
      const lobbyCode = visibility === 0 ? newCode().toUpperCase() : null;
      const result = await db.batch([
        stmt(
          `INSERT INTO games(host,pending,venue,start,fee,level,size,visibility,code) SELECT ?,1,?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM games WHERE venue=? AND cancel=0 AND abs(start-?)<?) AND NOT EXISTS(${outstanding}) AND EXISTS(SELECT 1 FROM players WHERE id=? AND status=1)`,
          p.id,
          venue,
          start,
          fee,
          tier,
          size,
          visibility,
          lobbyCode,
          venue,
          start,
          hour,
          p.id,
          now,
          p.id,
        ),
        stmt(
          "INSERT INTO spots(game,player,rating,position) SELECT id,?,?,? FROM games WHERE id=last_insert_rowid() AND host=? AND changes()=1",
          p.id,
          rating,
          position ?? p.preferredPosition ?? 10,
          p.id,
        ),
      ]);
      requireThat(result[1].meta.changes, "unavailable");
      return;
    }
    requireThat(valid(game, 1, 1e9));
    if (action === "join" || byCode) {
      requireThat(!due, "due");
      requireThat(position === undefined || valid(position, 0, 10));
      await write(
        `INSERT OR IGNORE INTO spots(game,player,rating,position) SELECT id,?,?,? FROM games g WHERE g.id=? AND g.cancel=0 AND g.start>? AND g.level=? AND g.visibility=? AND (g.visibility=1 OR g.code=?) AND (SELECT status FROM players WHERE id=?)=1 AND (SELECT count(*) FROM spots WHERE game=g.id)<2*g.size AND NOT EXISTS(${outstanding})`,
        p.id,
        rating,
        position ?? p.preferredPosition ?? 10,
        game,
        now,
        tier,
        byCode ? 0 : 1,
        byCode ? b.code.toUpperCase() : null,
        p.id,
        p.id,
        now,
      );
      return;
    }
    if (action === "leave") {
      await write(
        "DELETE FROM spots WHERE game=? AND player=? AND game IN(SELECT id FROM games WHERE start>? AND (coalesce(pending,0)=0 OR host<>?))",
        game,
        p.id,
        now,
        p.id,
      );
      return;
    }
    if (action === "chat") {

      const quick = b.quick ?? null,
        body = typeof b.body === "string" ? b.body.trim().normalize("NFC") : "";
      requireThat(
        quick === null
          ? body.length >= 1 &&
              body.length <= limits.message &&
              !/[\p{C}@<>]|https?:|www\.|\p{N}(?:[ .()-]*\p{N}){5}/iu.test(body)
          : valid(quick, 0, 5),
        "message",
      );
      await write(
        `INSERT INTO messages(game,author,sent,body,status,quick)
 SELECT g.id,s.player,?,?,?,? FROM games g JOIN spots s ON s.game=g.id JOIN players u ON u.id=s.player WHERE s.player=? AND u.status=1 AND g.id=? AND g.cancel=0 AND g.start>? AND (g.start>? OR coalesce(g.pending,0)=0) AND NOT EXISTS(SELECT 1 FROM messages WHERE author=? AND sent>?) AND (SELECT count(*) FROM messages WHERE author=? AND sent>?)<20`,
        now,
        quick === null ? body : "",
        quick === null ? 0 : 1,
        quick,
        p.id,
        game,
        now - 2 * hour,
        now,
        p.id,
        now - 4000,
        p.id,
        now - 600000,
      );
      return;
    }
    if (action === "score") {
      requireThat(valid(b.purple, 0, 99) && valid(b.green, 0, 99));
      await write(
        "INSERT OR IGNORE INTO results(game,player,purple,green) SELECT g.id,s.player,?,? FROM games g JOIN spots s ON s.game=g.id WHERE g.id=? AND s.player=? AND s.present=1 AND g.finished IS NOT NULL AND g.cancel=0",
        b.purple,
        b.green,
        game,
        p.id,
      );
      return;
    }
    requireThat(valid(target, 1, 1e9));
    const peer = await one(
      `SELECT t.player,s.present a,t.present b,g.finished,s.side=t.side same FROM spots s JOIN spots t ON t.game=s.game JOIN games g ON g.id=s.game WHERE s.game=? AND s.player=? AND t.id=? AND t.player!=s.player AND g.cancel=0`,
      game,
      p.id,
      target,
    );
    requireThat(peer);
    if (action === "report") {
      requireThat(valid(reason, 0, 4));
      await write(
        "INSERT OR IGNORE INTO reports(game,author,target,reason) VALUES(?,?,?,?)",
        game,
        p.id,
        peer.player,
        reason,
      );
      return;
    }
    requireThat(
      action === "rate" &&
        peer.a &&
        peer.b &&
        peer.same &&
        peer.finished &&
        Array.isArray(scores) &&
        scores.length === 6 &&
        scores.every((n) => valid(n, 1, 5)),
    );
    await write(
      "INSERT OR IGNORE INTO reviews(game,author,recipient,scores,comment) VALUES(?,?,?,?,?)",
      game,
      p.id,
      peer.player,
      JSON.stringify(scores),
      playerText(comment, limits.reviewComment) || null,
    );
    return;
  }
  let team = null;
  if (p.teamId) {
    const captain = await one("SELECT teamName,invite FROM players WHERE id=?", p.teamId);
    const members = await all(`SELECT id,name FROM players WHERE teamId=? AND ${eligible} ORDER BY id`, p.teamId,now,version);
    team = {
      name: captain?.teamName,
      invite: p.id === p.teamId ? captain?.invite : undefined,
      members: members.map(m => ({id:m.id,name:display(m.name)})),
    };
  }
  // As on the skill chart, round each skill before averaging all six.
  const leaders = await all(`WITH visits AS (
    SELECT player,count(*) played FROM spots s JOIN games g ON g.id=s.game
    WHERE s.present=1 AND g.finished>0 AND g.cancel=0 GROUP BY player
  ), skills AS (
    SELECT recipient,j.key,round(avg(j.value*20)) skill
    FROM reviews,json_each(scores) j GROUP BY recipient,j.key HAVING count(DISTINCT author)>=3
  ), ratings AS (
    SELECT recipient,round(avg(skill)) points FROM skills GROUP BY recipient
  )
  SELECT id,name,played,points FROM players JOIN visits ON player=id
  LEFT JOIN ratings ON recipient=id WHERE ranked=1 AND ${eligible} ORDER BY played DESC,id`,now,version);
  const rows = leaders.map(r => ({...r,name:display(r.name)}));
  const rankings = {
    played: rows.slice(0,10),
    points: rows.filter(r=>r.points!=null).sort((a,b)=>b.points-a.points).slice(0,10),
  };
  // A score needs a strict majority of attendees, including both sides.
  const career = await one(
    `WITH appearances AS (
       SELECT g.id,s.side FROM games g JOIN spots s ON s.game=g.id
       WHERE s.player=? AND s.present=1 AND g.finished>0 AND g.cancel=0
     ), agreed AS (
       SELECT r.game,r.purple,r.green FROM results r
       JOIN appearances a ON a.id=r.game
       JOIN spots s ON s.game=r.game AND s.player=r.player AND s.present=1
       GROUP BY r.game,r.purple,r.green
       HAVING count(DISTINCT s.side)=2 AND count(*)*2 >
         (SELECT count(*) FROM spots x WHERE x.game=r.game AND x.present=1)
     ), outcomes AS (
       SELECT (purple-green)*CASE side WHEN 0 THEN 1 WHEN 1 THEN -1 END AS margin
       FROM appearances LEFT JOIN agreed ON game=id
     )
     SELECT count(*) played,count(margin) settled,
       count(CASE WHEN margin>0 THEN 1 END) wins,
       count(CASE WHEN margin=0 THEN 1 END) draws,
       count(CASE WHEN margin<0 THEN 1 END) losses FROM outcomes`,
    p.id,
  );
  career.reviewers = new Set(reviews.map(r => r.author)).size;
  const me = verified ? p.id : 0;
  const games = await all(
    `SELECT g.*,count(s.id) AS total,max(CASE WHEN s.player=? THEN s.id ELSE 0 END) AS mine FROM games g LEFT JOIN spots s ON g.id=s.game WHERE (g.start>? OR g.id=? OR (?=1 AND g.finished IS NULL AND g.cancel=0)) AND (coalesce(g.pending,0)=0 OR g.start>? OR ?=1 OR g.cancel=1) GROUP BY g.id HAVING mine>0 OR ?=1 OR (g.visibility=1 AND g.start>? AND g.cancel=0 AND ?=1) ORDER BY g.start`,
    me,
    now - 30 * day,
    due || 0,
    +admin,
    now,
    +admin,
    +admin,
    now,
    +!!verified,
  );
  const roster =
    admin || verified
      ? await all(
          `SELECT s.*,u.name,u.bio,u.status,r.id rated,f.id flagged FROM spots s JOIN games g ON g.id=s.game JOIN players u ON u.id=s.player LEFT JOIN reviews r ON r.game=g.id AND r.author=? AND r.recipient=s.player LEFT JOIN reports f ON f.game=g.id AND f.author=? AND f.target=s.player WHERE (g.start>? OR g.id=? OR (?=1 AND g.finished IS NULL)) AND (?=1 OR EXISTS(SELECT 1 FROM spots z WHERE z.game=g.id AND z.player=?))`,
          me,
          me,
          now - 30 * day,
          due || 0,
          +admin,
          +admin,
          me,
        )
      : [];
  const chat = await all(
    `SELECT m.*,u.name FROM messages m JOIN players u ON u.id=m.author JOIN games g ON g.id=m.game WHERE m.sent>? AND g.cancel=0 AND m.status>=0 AND u.status=1 AND (?=1 OR (EXISTS(SELECT 1 FROM spots s WHERE s.game=g.id AND s.player=?) AND (m.status=1 OR m.author=?))) ORDER BY m.id DESC LIMIT 500`,
    now - 30 * day,
    +admin,
    me,
    me,
  );
  const counts = await all(
    `SELECT r.game,r.purple,r.green,count(*) votes,max(CASE WHEN r.player=? THEN 1 ELSE 0 END) own
 FROM results r JOIN games g ON g.id=r.game WHERE (g.start>? OR g.id=?) AND (?=1 OR EXISTS(SELECT 1 FROM results x WHERE x.game=r.game AND x.player=?)) GROUP BY r.game,r.purple,r.green ORDER BY votes DESC`,
    me,
    now - 30 * day,
    due || 0,
    +admin,
    me,
  );
  for (let g of games) {
    const rows = roster.filter((s) => s.game === g.id);
    g.creator = g.host === me;
    if (!g.creator) delete g.code;
    delete g.host;
    if (!admin) delete g.checker;
    g.squad = balance(rows).map(({ player, ...s }) => {
      let row = rows.find((x) => x.id === s.id);
      return {
        ...s,
        position: row.position,
        bio: row.bio,
        team: row.side ?? s.team,
        name: admin ? row.name : display(row.name),
        blocked: row.status !== 1,
        account: admin ? player : undefined,
        rated: !!row.rated,
        flagged: !!row.flagged,
      };
    });
    g.result = counts.find((x) => x.game === g.id && x.own);
    g.tally = counts.filter((x) => x.game === g.id);
    g.chat = chat
      .filter((m) => m.game === g.id)
      .slice(0, 60)
      .reverse()
      .map((m) => ({
        ...m,
        author: admin ? m.author : undefined,
        self: m.author === me,
        name: display(m.name),
      }));
  }
  return {
    admin,
    videoEnabled,
    feedback: reviews.map(r => r.comment).filter(Boolean).slice(0, 20),
    p: {id:p.id,name:p.name,bio:p.bio,preferredPosition:p.preferredPosition,status:p.status,version:p.version,cnieUntil:p.cnieUntil,teamId:p.teamId,ranked:p.ranked,checkMethod:p.checkMethod,meetCode:null},
    skills,
    ready,
    tier,
    rating,
    games,
    now,
    due,
    verified,
    version,
    assignment: verified
      ? visibleVideo(await one(
          "SELECT id,name,videoRequested,videoAt,videoHost,meetCode FROM players WHERE reviewer=? AND status>=0 AND version=?",
          me,
          version,
        ),me)
      : null,
    stats: admin
      ? await one(
          `WITH recent AS (SELECT id,size FROM games WHERE finished>=? AND cancel=0),
    visits AS (SELECT player,count(*) n FROM spots WHERE present=1 AND game IN(SELECT id FROM recent) GROUP BY player)
    SELECT (SELECT count(*) FROM recent) games, (SELECT coalesce(sum(size*2),0) FROM recent) capacity,
    (SELECT coalesce(sum(n),0) FROM visits) seats,(SELECT count(*) FROM visits) players,(SELECT count(*) FROM visits WHERE n>1) returningPlayers`,
          now - 30 * day,
        )
      : null,
    queue,
    team, rankings, career,
    canScan: admin || !!(await one(`SELECT id FROM games WHERE checker=? AND ${liveLobby} LIMIT 1`,me,now,now)),
    reports: admin ? await all("SELECT * FROM reports WHERE closed=0") : [],
    moderation: admin ? chat.filter((m) => !m.status) : [],
  };
}
function display(n) {
  let parts = (n || "").split(" ");
  return parts[0] + " " + (parts.at(-1)[0] || "") + ".";
}
