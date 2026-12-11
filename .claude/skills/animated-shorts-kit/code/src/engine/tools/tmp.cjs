// Point TEMP/TMP at D:\youtube-shorts\.tmp (Windows only) so Remotion bundles do not fill C:. Require this before calling remotion.
const fs = require('fs');
const TMP_DIR = 'D:\\youtube-shorts\\.tmp';
if (process.platform === 'win32') {
  fs.mkdirSync(TMP_DIR, {recursive: true});
  process.env.TEMP = process.env.TMP = TMP_DIR;
}
module.exports = {TMP_DIR};