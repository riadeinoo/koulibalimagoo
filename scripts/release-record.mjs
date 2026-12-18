import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { extname } from "node:path";
import assert from "node:assert/strict";

const digest = file => createHash("sha256").update(readFileSync(file)).digest("hex");
const approved = new Set([".js",".css",".woff",".woff2",".jpg",".webp",".svg"]);
const metadata = new Set(["_headers",".assetsignore","vinext-client-entry-manifest.json",".vite/manifest.json"]);
const entries = {};
for (const area of ["client","server"]) {
  for (const path of readdirSync("dist/"+area,{recursive:true}).sort()) {
    const name = path.replaceAll("\\","/");
    const file = "dist/"+area+"/"+name;
    if (!statSync(file).isFile()) continue;
    if (area==="client")
      assert.ok(approved.has(extname(name)) || metadata.has(name),"Unapproved client artifact type. Review the release manifest.");
    if (extname(name)===".js")
      assert.ok(!/__kora_demo|kora-local-demo|resetDemo/.test(readFileSync(file,"utf8")),"Unexpected demo marker");
    entries[area+"/"+name]=digest(file);
  }
}
assert.ok(entries["server/wrangler.json"] && entries["server/index.js"]);
const pkg=JSON.parse(readFileSync("package.json","utf8"));
const lock=JSON.parse(readFileSync("package-lock.json","utf8"));
const dependencies = Object.fromEntries([...Object.keys(pkg.dependencies),...Object.keys(pkg.devDependencies)]
  .map(name=>[name,lock.packages["node_modules/"+name].version]));
mkdirSync("outputs",{recursive:true});
writeFileSync("outputs/release-record.json",JSON.stringify({
  generated:new Date().toISOString(), intendedAudience:"private adult pilot", hostedPolicy:"unverified",
  lockfile:digest("package-lock.json"), dependencies, entries,
},null,2));
console.log("Release manifest written for",Object.keys(entries).length,"files");
