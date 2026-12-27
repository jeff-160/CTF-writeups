import numpy as np
from PIL import Image

WIDTH = 137

src = "ahyeon.png"
img = np.array(Image.open(src).convert("RGB"))

# Every Piet colour (including black and white) has channels in {0, 192, 255}.
# In this image, only the hidden pixels match exactly.
mask = np.isin(img, [0, 192, 255]).all(axis=2)

# drop non-Piet combinations such as (0,192,255)
mask &= ~((img == 192).any(axis=2) & (img == 255).any(axis=2) & (img == 0).any(axis=2))

program = img[mask].reshape(-1, WIDTH, 3)

Image.fromarray(program).save("piet.png")