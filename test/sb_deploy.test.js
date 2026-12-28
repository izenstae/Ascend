/* the published site holds every file the app saves for offline use: runs the workflow's own "Assemble the site" step in a scratch folder */
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");
const root = path.join(__dirname, ".."), yml = fs.readFileSync(path.join(root, ".github/workflows/deploy.yml"), "utf8");
const step = yml.split("- name: Assemble the site\n")[1].split("\n      - ")[0].split("run: |\n")[1];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "site-"));
let bad = 0, n = 0;
try {
  cp.execFileSync("bash", ["-e", "-c", step.replace(/_site/g, '"$SITE"')], { cwd: root, env: Object.assign({}, process.env, { SITE: tmp }) });
  const core = JSON.parse(/CORE = (\[[\s\S]*?\]);/.exec(fs.readFileSync(path.join(root, "sw.js"), "utf8"))[1]);
  core.forEach(function (u) { n++; if (!fs.existsSync(path.join(tmp, u))) { bad++; console.log("FAIL the site is published without " + u); } });
  if (n < 50) { bad++; console.log("FAIL only " + n + " offline files found in sw.js"); }
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }
console.log(bad ? "FAIL sb_deploy: " + bad + " of " + n + " files" : "deploy: " + n + "/" + n + " offline files are published");
process.exit(bad ? 1 : 0);
