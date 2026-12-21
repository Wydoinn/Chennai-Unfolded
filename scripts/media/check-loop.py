"""Decode and inspect the exported film, including the transition back to frame zero."""
import cv2
import numpy as np

capture = cv2.VideoCapture('public/video/marina.mp4')
assert capture.isOpened() and abs(capture.get(cv2.CAP_PROP_FPS) - 24) < .01
changes = []
first = previous = None
while True:
    ok, frame = capture.read()
    if not ok:
        break
    assert frame.shape == (520, 1092, 3)
    current = cv2.resize(frame, (546, 260), interpolation=cv2.INTER_AREA)
    if first is None:
        first = current
    else:
        changes.append(cv2.absdiff(current, previous).mean())
    previous = current
capture.release()
assert len(changes) == 383
seam = cv2.absdiff(first, previous).mean()
print(f'384 frames, mean adjacent difference {np.mean(changes):.3f}, '
      f'p95 {np.percentile(changes, 95):.3f}, max {max(changes):.3f}, wrap {seam:.3f}')
# A relative guard against a stuck export, blank frame or sudden hard cut.
assert np.mean(changes) > .1 and max(*changes, seam) < np.median(changes) * 2
