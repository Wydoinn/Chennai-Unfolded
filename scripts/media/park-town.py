"""Estimate the closing scene's inverse depth. Only a small grid goes to the client."""
from pathlib import Path

import cv2
import numpy as np
import torch
from transformers import AutoImageProcessor, AutoModelForDepthEstimation

model_id = 'depth-anything/Depth-Anything-V2-Small-hf'
revision = '5426e4f0f36572d16453bbda7a8389317b1bef99'
device = 'mps' if torch.backends.mps.is_available() else 'cpu'
print('Depth Anything V2 Small on', device, flush=True)
processor = AutoImageProcessor.from_pretrained(model_id, revision=revision)
model = AutoModelForDepthEstimation.from_pretrained(model_id, revision=revision).eval().to(device)
image = cv2.imread('media/illustrations/park-town.png')
batch = processor(images=cv2.cvtColor(image, cv2.COLOR_BGR2RGB), return_tensors='pt').to(device)
with torch.inference_mode():
    raw = model(**batch).predicted_depth[0].float().cpu().numpy()
far, near = np.percentile(raw, [1, 99.7])
depth = np.clip((raw - far) / (near - far), 0, 1)
# Extend the tower plane past its silhouette to keep the roof straight in motion.
depth = cv2.dilate(depth, np.ones((13, 13), 'uint8'))
grid = cv2.resize(depth, (192, 72), interpolation=cv2.INTER_AREA)
grid = cv2.GaussianBlur(grid, (0, 0), 1.1)
Path('public/scenes/park-town.bin').write_bytes(np.uint8(grid * 255).tobytes())
print(raw.shape, grid.shape)
