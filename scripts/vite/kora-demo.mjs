import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { handle, Rejected } from "../../app/api/logic.mjs";

// This database never receives a Worker binding or a signed-in user's ID.
export async function createDemo() {
  const sql = new DatabaseSync(":memory:");
  for (const file of readdirSync("drizzle").filter(f => f.endsWith(".sql")).sort())
    sql.exec(readFileSync("drizzle/" + file, "utf8"));
  const db = {
    prepare(query) {
      const stmt = sql.prepare(query);
      return { bind: (...args) => ({
        first: () => stmt.get(...args),
        all: () => ({ results: stmt.all(...args) }),
        run: () => ({ meta: stmt.run(...args) }),
      }) };
    },
    batch(ops) {
      sql.exec("BEGIN");
      try {
        const rows = ops.map(op => op.run());
        sql.exec("COMMIT");
        return rows;
      } catch (error) {
        sql.exec("ROLLBACK");
        throw error;
      }
    },
  };
  const names = ["Admin","Amal","Bilal","Chaima","Driss","Elias","Farah",
    "Ghita","Hamza","Imane","Jamal","Pending"].map(name => name+" Demo");
  const run = (index, body) => handle(db, "fixture-" + index, index === 0, body, Date.now(), true);
  const { version } = await run(0);
  const profiles = [];
  for (const [i, name] of names.entries()) {
    await run(i, {action:"register", terms:version, name, adult:true, level:1});
    profiles.push((await run(i)).p);
  }
  const approve = (reviewer, player) => run(reviewer, {
    action:"approve", method:"person", verified:true, document:"MA-CNIE",
    target:player.id, code:player.code, until:Date.now()+300*86400000,
  });
  for (const player of profiles.slice(1,-1)) await approve(0,player);
  await run(0, {action:"delegate",target:profiles[1].id});
  await approve(1,profiles[0]);
  return { names, run, close: () => sql.close() };
}

export function demoPlugin() {
  return {
    name: "kora-local-demo",
    apply: "serve",
    enforce: "pre",
    configureServer(server) {
      let demo;
      server.httpServer?.once("close", () => demo?.then(d => d.close()));
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split("?")[0] !== "/__kora_demo") return next();
        function reply(status, value) {
          res.writeHead(status, {"Content-Type":"application/json","Cache-Control":"no-store"});
          res.end(JSON.stringify(value));
        }
        if (!["127.0.0.1","::1","::ffff:127.0.0.1"].includes(req.socket.remoteAddress)
          || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host)
          || (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin"))
          return reply(403, {error:"local"});
        try {
          const url = new URL(req.url, "http://localhost");
          const index = Number(url.searchParams.get("player"));
          let body;
          if (req.method === "POST") {
            if (req.headers["x-kora"] !== "1" || req.headers["content-type"] !== "application/json")
              return reply(403,{error:"invalid"});
            let raw = "";
            for await (const chunk of req) {
              raw += chunk;
              if (raw.length > 2048) return reply(400,{error:"invalid"});
            }
            body = JSON.parse(raw);
            if (!body?.action) return reply(400,{error:"invalid"});
          } else if (req.method !== "GET") return reply(405,{error:"invalid"});
          const state = await (demo ??= createDemo());
          if (!Number.isInteger(index) || !state.names[index]) return reply(400,{error:"invalid"});
          if (body?.action === "resetDemo") {
            demo = createDemo();
            await demo;
            state.close();
            return reply(200,{ok:true});
          }
          const data = await state.run(index,body);
          return reply(200,body ? (data ?? {ok:true}) : {...data,demo:{index,names:state.names}});
        } catch (error) {
          if (error instanceof Rejected) return reply(409,{error:error.message});
          return reply(500,{error:"server"});
        }
      });
    },
  };
}
