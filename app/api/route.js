import { env } from "cloudflare:workers";
import { getChatGPTUser } from "../chatgpt-auth";
import { handle, Rejected } from "./logic.mjs";
import { readAction, RequestError, budget, maintain, record } from "./controls.mjs";

export const dynamic = "force-dynamic";
async function serve(req) {
  const json = (data,status=200,extra={}) => Response.json(data,{
    status, headers:{"Cache-Control":"private, no-store",...extra},
  });
  const now = Date.now();
  let body = {};
  try {
    const user = await getChatGPTUser();
    if (!user) return json({error:"login"},401);
    if (req.method==="POST") body = await readAction(req);
    const allowance = await budget(env.DB,user.userId,body.action,now);
    if (!allowance.allowed) {
      if (allowance.alert) await record(env.DB,body.action,"limited",now);
      return json({error:"limited"},429,{"Retry-After":String(allowance.retry)});
    }
    if (allowance.first) {
      try { await maintain(env.DB,now); }
      catch { console.error("KORA_MAINTENANCE_FAILED"); }
    }
    const admin = env.KORA_ADMIN_ID ? user.userId===env.KORA_ADMIN_ID :
      !!env.KORA_ADMIN && user.email.toLowerCase()===env.KORA_ADMIN.toLowerCase();
    const video = import.meta.env.DEV || env.KORA_VIDEO_APPROVED==="true";
    const data = await handle(env.DB,user.userId,admin,body,now,video);
    await record(env.DB,body.action,"ok",now);
    return json(data ?? {ok:true});
  } catch(error) {
    if (error instanceof RequestError) return json({error:"invalid"},error.status);
    if (error instanceof Rejected) {
      await record(env.DB,body.action,"rejected",now);
      return json({error:error.message},409);
    }
    await record(env.DB,body.action,"error",now);
    return json({error:"server"},500);
  }
}
export const GET=serve;
export const POST=serve;
