// npm.cmd run clean-tmp: delete the remotion-* folders in D:\youtube-shorts\.tmp. Do not run during a render.
const fs = require('fs');
const path = require('path');
const {TMP_DIR} = require('./tmp.cjs');
let n = 0;
if (fs.existsSync(TMP_DIR)) {
  for (const e of fs.readdirSync(TMP_DIR, {withFileTypes: true})) {
    if (!e.isDirectory() || !e.name.startsWith('remotion-')) continue;
    fs.rmSync(path.join(TMP_DIR, e.name), {recursive: true, force: true});
    n++;
  }
}
console.log(`clean-tmp: deleted ${n} remotion-* folder(s) in ${TMP_DIR}`);