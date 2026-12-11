import {Config} from '@remotion/cli/config';
import path from 'path';
import webpack from 'webpack';
require('./src/engine/tools/tmp.cjs'); // temp files on D:, also for direct npx remotion calls
// The cinematic look loads ~50 files before its first frame and names any that is stuck (render/cinematic/assets.ts, 90 s); Remotion's default
// 30 s limit would stop a slow PC before that, with a message that names no file. An explicit --timeout still wins.
Config.setDelayRenderTimeoutInMilliseconds(120000);
// Mac: use the GPU (Metal). Other systems keep Remotion's default.
if (process.platform === 'darwin') Config.setChromiumOpenGlRenderer('angle');
// @story = src/videos/<VIDEO> (render.command sets VIDEO).
// LIGHT: REMOTION_LOOK=lite (default) | full. "full" swaps engine/chars for engine/chars_full (face light + brush line weight).
Config.overrideWebpackConfig((c) => {
  const v = process.env.VIDEO || '12_accidental_invasion';
  const full = process.env.REMOTION_LOOK === 'full';
  const plugins = full ? [...(c.plugins ?? []), new webpack.NormalModuleReplacementPlugin(/(^|\/)chars\/(rig|charparts|faceLight)$/, (r: any) => { r.request = r.request.replace(/chars\/(rig|charparts|faceLight)$/, 'chars_full/$1'); })] : c.plugins;
  return {...c, plugins, resolve: {...c.resolve, alias: {...(c.resolve?.alias ?? {}), '@story': path.resolve(process.cwd(), 'src/videos', v)}}};
});

