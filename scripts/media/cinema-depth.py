"""Build the photo relief geometry for the city film. No model is shipped to visitors."""
from pathlib import Path
import cv2
import torch
import numpy as np
from transformers import AutoImageProcessor, AutoModelForDepthEstimation

model_id = 'depth-anything/Depth-Anything-V2-Small-hf'
revision = '5426e4f0f36572d16453bbda7a8389317b1bef99'
device = 'mps' if torch.backends.mps.is_available() else 'cpu'
print('Depth Anything V2 Small on', device, flush=True)
processor = AutoImageProcessor.from_pretrained(model_id, revision=revision)
model = AutoModelForDepthEstimation.from_pretrained(model_id, revision=revision).eval().to(device)
root = Path("public/scenes/cinema")
for name in ("light", "central", "ripon"):
    image = cv2.imread(str(root / f"{name}.webp"))
    batch = processor(images=cv2.cvtColor(image, cv2.COLOR_BGR2RGB), return_tensors='pt').to(device)
    with torch.inference_mode():
        raw = model(**batch).predicted_depth[0].float().cpu().numpy()
    near, far = np.percentile(raw,[99.8,0.5])
    depth = np.clip((raw - far) / (near - far), 0, 1)
    print(name,depth.shape)


    # Preserve a separate sky at optical infinity. The coarse model provides a
    # trimap. Colour and local contrast recover narrow rails and aerials.
    h, w = image.shape[:2]
    if name != "ripon":
        b, g, r = image.astype('float32').transpose(2,0,1)
        d = cv2.resize(depth, (w, h))
        if name == 'light':
            sky = (b > 164) & (b > r + 10) & (g > 128)
            matte = np.where(d < .026, True, (d < .107) & sky)
            # The white stripes and pale roofs otherwise key out as sky.
            matte[int(.632*h):] = False
            tower = np.array([(410,237),(451,237),(452,409),(411,409)])
            tower = np.int32(tower * [w / 840, h / 630])
            cv2.fillConvexPoly(matte.view('uint8'),tower,0)
            # Pin the striped tower to one plane. The far skyline sits behind
            # the beach. Only the sand rises steeply in inverse depth.
            x, y = np.meshgrid(np.linspace(0,1,depth.shape[1]), np.linspace(0,1,depth.shape[0]))
            ground = np.maximum(0, (y-.731)/.269)
            depth = .29 + .71*ground
            depth[(x > .474) & (x < .548) & (y < .67)] = .36
            depth = cv2.GaussianBlur(depth,(0,0),2)
        else:
            sky = (b > r+27) & (b > g+11) & (b > 105)
            matte = np.where(d < .033, True, (d < .37) & sky)
            # Extend architecture into the occluded area to keep the relief
            # mesh upright at its cut edges. Remove noisy isolated spikes.
            depth = cv2.dilate(depth,np.ones((7,7),'uint8'))
            depth = cv2.GaussianBlur(np.clip(depth,.27,.72),(0,0),3)
        matte = cv2.GaussianBlur(np.uint8(~matte)*255,(3,3),.7)
        assert cv2.imwrite(str(root / f'{name}-mask.png'),matte)
        # Reconstruct only the sky behind the silhouette. Keep the actual
        # photographic gradient by interpolating along each scanline.
        small = cv2.resize(image, (512,320), interpolation=cv2.INTER_AREA)
        blocked = cv2.resize(matte, (512,320),interpolation=cv2.INTER_AREA)>0
        if name == 'light':
            blocked[100:,:95] = 1
            blocked[100:,475:] = 1
        blocked = cv2.dilate(np.uint8(blocked),np.ones((5,5),'uint8'))
        for j,row in enumerate(small):
            clean = np.where(blocked[j]==0)[0]
            if len(clean)<24:
                row[:] = small[j-1]
            else:
                for channel in row.T:
                    channel[:] = np.interp(np.arange(len(row)),clean,channel[clean])
        sky = cv2.GaussianBlur(small, (0,0), 1.7)
        assert cv2.imwrite(str(root / f'{name}-sky.webp'),sky,[cv2.IMWRITE_WEBP_QUALITY,90])
    else:
        # Smooth sub-pixel details on the roofs, retaining the courtyard edge.
        depth = cv2.bilateralFilter(depth.astype('float32'),11,.09,4)
        depth = cv2.GaussianBlur(depth,(0,0),2.5)
    # One inverse-depth sample for each relief vertex. Width and height
    # prefix are little-endian uint16. Row 0 is the top of the photograph.
    grid = cv2.resize(depth,(321,201), interpolation=cv2.INTER_AREA)
    (root / f'{name}.bin').write_bytes(np.asarray(grid.shape[::-1],'<u2').tobytes()+np.uint8(grid*255).tobytes())
