// npm script wrapper: node src/engine/tools/remotion.cjs [KEY=value ...] <remotion args>
require('./tmp.cjs');
const {spawnSync} = require('child_process');
const path = require('path');
const args = process.argv.slice(2);
while (/^[A-Z_]+=/.test(args[0] || '')) { const [key, value] = args.shift().split('='); process.env[key] = value; }
const cli = path.resolve(__dirname, '../../../node_modules/@remotion/cli/remotion-cli.js');
process.exit(spawnSync(process.execPath, [cli, ...args], {stdio: 'inherit'}).status ?? 1);