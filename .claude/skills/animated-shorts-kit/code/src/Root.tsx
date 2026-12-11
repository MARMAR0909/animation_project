// Registers the video chosen by the VIDEO env var (render.command asks). Story = src/videos/<VIDEO>/.
import {Composition} from 'remotion';
import {Video, TOTAL} from './engine/render/Video';
export const Root = () => (<>
  <Composition id="Video" component={Video} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
  <Composition id="Preview" component={Video} durationInFrames={TOTAL} fps={30} width={540} height={960} />
</>);
// Registry of videos under src/videos (maintained by new-short.ps1). Selection at render time = the VIDEO env var, not this list.
// VIDEO_IDS:begin
export const VIDEO_IDS: string[] = ['07_olympic_marathon', '08_iron_mike', '09_emu_war', '10_pirate_radio', '11_case_001', '12_accidental_invasion', '13_garbage_barge'];
// VIDEO_IDS:end
