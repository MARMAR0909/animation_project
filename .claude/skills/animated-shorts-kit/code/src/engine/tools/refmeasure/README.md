# refmeasure: measure a Short the same way as the references

Same numbers for a reference clip and for our own render, so the scorecard (`references/09_REFERENCE_SCORECARD.md`) compares like with like.
Needs `pip install opencv-python-headless scikit-image scipy`. Clips must be 30 fps; any size (analysed at 180x320).

```
python analyze.py clip.mp4 clip.json        # per-frame: SSIM, histogram, flow residual, global motion (LK + RANSAC), dissolve fit, luma/sat
python stats.py clip.json >> stats.jsonl    # hard cuts, 3-6 frame dissolves, ASL, % moving, moves (push/pull/lateral/tilt), look
python verify.py clip cuts <folder>         # strips around every candidate cut -> verify/clip_cuts_N.jpg  (use `dis` for dissolves)
```

The detector over-counts: character pops, flashes, pulsing props and fast camera moves can look like cuts, and iris/whip
transitions are flagged as cuts. **Check every candidate on the verify strips by eye** before trusting a count.
Run `mkdir verify` first. Reference clips stay in the private `noxbit-refs` repo; never commit clips or frames here.
