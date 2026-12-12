"""PHONE-VIDEO MOCAP -> Noodle beat keys (from Short #13).

Film yourself acting ONE line (3-6 s, whole body in frame, phone held still, plain background, good light, you facing the phone at ~3/4).
Then (from code/):
    python src/engine/tools/mocap.py <clip.mp4> <video_id> <name> [--every 3] [--mirror]
It writes src/videos/<video_id>/mocap/<name>.ts:  export const <NAME>: Beat[] = [[t, {aL, aR, lean, tilt, dz...}, {ease, d}], ...]
(t = frames at 30 fps from the clip start). Use it in stage.ts like any beat list, shifted to the line's start:
    import {NAME} from './mocap/name';
    beats: b([...NAME.map(([t, p, o]) => [t + LINE_START, p, o] as Beat)])
Face, fingers and lip sync are NOT captured (keep expr / hands / mouth.ts as before); the legs and feet stay on the rig (no foot sliding).

How it maps: MediaPipe Pose (Google, free, runs offline) gives 3D body joints in metres around the hips. Each hand becomes an IK target
{ik: [side, up]} relative to the hip, scaled from YOUR shoulder height to Noodle's (RIG_SHOULDER); the torso angle becomes lean, the head
roll becomes tilt, how far the hands reach toward the camera becomes dz. Keys every `--every` frames, eased 'smooth', lightly smoothed.
Needs: pip install mediapipe opencv-python-headless ; the model file is downloaded once next to this script (storage.googleapis.com).
"""
import argparse, math, os, sys, urllib.request

MODEL_URL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task'
RIG_SHOULDER = 0.45   # Noodle: shoulder height above the hip in the rig's IK units (salute hand ~0.79, chin ~0.55)
FPS = 30

def model_path():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pose_landmarker_full.task')
    if not os.path.exists(p):
        print('downloading the MediaPipe pose model (9 MB) ...')
        urllib.request.urlretrieve(MODEL_URL, p)
    return p

def track(clip):
    import cv2, mediapipe as mp
    from mediapipe.tasks import python as mpt
    from mediapipe.tasks.python import vision
    opts = vision.PoseLandmarkerOptions(base_options=mpt.BaseOptions(model_asset_path=model_path()), running_mode=vision.RunningMode.VIDEO, num_poses=1)
    lm = vision.PoseLandmarker.create_from_options(opts)
    cap = cv2.VideoCapture(clip); src_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    out, i = [], 0
    while True:
        ok, frame = cap.read()
        if not ok: break
        img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
        r = lm.detect_for_video(img, int(i * 1000 / src_fps))
        out.append((i / src_fps, r.pose_world_landmarks[0] if r.pose_world_landmarks else None)); i += 1
    lm.close(); cap.release()
    return out

def pose_of(w, mirror):
    # MediaPipe world landmarks: metres, origin between the hips, x = subject's... image right, y DOWN, z toward the camera negative
    P = lambda k: (w[k].x * (-1 if mirror else 1), -w[k].y, -w[k].z)
    LS, RS, LW, RW, LH, RH, LE, RE = P(11), P(12), P(15), P(16), P(23), P(24), P(7), P(8)
    hip = [(LH[j] + RH[j]) / 2 for j in range(3)]; sh = [(LS[j] + RS[j]) / 2 for j in range(3)]
    s = RIG_SHOULDER / max(0.2, sh[1] - hip[1])
    # the SUBJECT's left is image right; "+x = this arm's side"
    side = lambda wr, sign: [round(sign * (wr[0] - hip[0]) * s, 3), round((wr[1] - hip[1]) * s, 3)]
    aL = side(LW, 1 if LS[0] > RS[0] else -1); aR = side(RW, 1 if RS[0] > LS[0] else -1)
    lean = math.atan2(sh[0] - hip[0], sh[1] - hip[1]) * 0.6
    tilt = math.atan2(LE[1] - RE[1], abs(LE[0] - RE[0]) + 1e-6) * 0.5
    dzL = max(0.0, min(0.3, (LW[2] - sh[2]) * s)); dzR = max(0.0, min(0.3, (RW[2] - sh[2]) * s))
    return {'aL': aL, 'aR': aR, 'lean': lean, 'tilt': tilt, 'dzL': dzL, 'dzR': dzR}

def smooth(seq, k=0.5):
    out, prev = [], None
    for p in seq:
        if prev is None: prev = p
        else:
            prev = {key: ([prev[key][j] * k + p[key][j] * (1 - k) for j in range(2)] if isinstance(p[key], list) else prev[key] * k + p[key] * (1 - k)) for key in p}
        out.append(prev)
    return out

def main():
    a = argparse.ArgumentParser(); a.add_argument('clip'); a.add_argument('video'); a.add_argument('name')
    a.add_argument('--every', type=int, default=3); a.add_argument('--mirror', action='store_true'); o = a.parse_args()
    frames = track(o.clip)
    good = [(t, pose_of(w, o.mirror)) for t, w in frames if w is not None]
    if not good: sys.exit('no person found in the clip: whole body in frame, good light, phone still')
    print(f'{len(good)}/{len(frames)} frames tracked')
    poses = smooth([p for _, p in good]); times = [t for t, _ in good]
    keys, last = [], -99
    for t, p in zip(times, poses):
        f = round(t * FPS)
        if f - last < o.every: continue
        last = f
        r = lambda v: round(v, 3)
        keys.append(f"  [{f}, {{aL: {{ik: [{r(p['aL'][0])}, {r(p['aL'][1])}]}}, aR: {{ik: [{r(p['aR'][0])}, {r(p['aR'][1])}]}}, lean: {r(p['lean'])}, tilt: {r(p['tilt'])}, dzL: {r(p['dzL'])}, dzR: {r(p['dzR'])}}}, {{ease: 'smooth', d: {o.every + 1}, drift: 0, smear: false}}],")
    const = o.name.upper().replace('-', '_')
    d = os.path.join('src', 'videos', o.video, 'mocap'); os.makedirs(d, exist_ok=True)
    path = os.path.join(d, f'{o.name}.ts')
    with open(path, 'w', newline='\n') as fh:
        fh.write(f"// generated by src/engine/tools/mocap.py from {os.path.basename(o.clip)} ({len(keys)} keys, {o.every}-frame spacing). Re-run to regenerate.\n")
        fh.write("import type {Beat} from '../../../engine/chars/acting';\n")
        fh.write(f"export const {const}: Beat[] = [\n" + '\n'.join(keys) + "\n];\n")
    print('wrote', path)

if __name__ == '__main__':
    main()
