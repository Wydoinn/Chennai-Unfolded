"""Run once from project root using .venv-media/bin/python scripts/media/depth.py"""
import cv2
import torch
import numpy as np
from transformers import AutoImageProcessor, AutoModelForDepthEstimation

model_id = 'depth-anything/Depth-Anything-V2-Small-hf'
revision = '5426e4f0f36572d16453bbda7a8389317b1bef99'
device = 'mps' if torch.backends.mps.is_available() else 'cpu'
print('Depth Anything V2 Small on', device, flush=True)
source = cv2.imread('media/marina/marina-clean.png')
processor = AutoImageProcessor.from_pretrained(model_id, revision=revision)
model = AutoModelForDepthEstimation.from_pretrained(model_id, revision=revision).eval().to(device)
batch = processor(images=cv2.cvtColor(source, cv2.COLOR_BGR2RGB), return_tensors='pt').to(device)
with torch.inference_mode():
    depth = model(**batch).predicted_depth[0].float().cpu().numpy()
depth = cv2.normalize(depth, None, 0, 255, cv2.NORM_MINMAX)
assert cv2.imwrite('media/marina/marina-depth.png', np.uint8(depth))
print('Raw inverse depth', depth.shape)
