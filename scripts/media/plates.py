"""Bake the print layers. Coordinates are in the master artwork, except for the 3x boat matte."""
import cv2 as cv
import numpy as np
from pathlib import Path

out = Path('public/scenes/tide')
out.mkdir(exist_ok=True)
master = cv.imread('public/images/art/marina.webp')
clean = cv.imread('media/marina/marina-clean.png')
h, w = clean.shape[:2]
assert (w, h) == (1816, 866)

def webp(name, im, quality):
    assert cv.imwrite(str(out / (name+'.webp')), im, [cv.IMWRITE_WEBP_QUALITY, quality])

# Preserve the painter's rigging. Matte traced at three times the original resolution.
matte = np.zeros((627, 1200), np.uint8)
def ink(points):
    cv.fillPoly(matte,[np.array(points, np.int32)],255,cv.LINE_AA)
ink([(60,278),(72,273),(100,281),(170,307),(179,310),(183,333),(235,346),
 (240,354),(332,374),(345,374),(356,382),(396,390),(400,343),(414,341),(419,324),
 (437,320),(443,340),(467,345),(470,383),(478,381),(514,353),(539,367),(543,401),
 (561,386),(588,378),(640,348),(687,328),(710,324),(745,335),(788,359),
 (836,406),(876,401),(885,393),(965,394),(1090,383),(1146,396),
 (1142,417),(1134,419),(1103,487),(1079,529),(981,540),(820,556),
 (630,566),(420,569),(300,565),(215,571),(171,498),(104,363),(96,362)])
cv.fillPoly(matte, [np.array([(112,325),(135,302),(165,313),(168,337)],np.int32)], 0,cv.LINE_AA)
ink([(479,410),(480,249),(474,245),(480,230),(485,72),(480,64),(485,52),(496,53),
 (501,72),(497,231),(502,245),(495,250),(495,414)])
ink([(501,73),(570,95),(654,109),(647,115),(590,115),(650,128),(626,133),(580,134),
 (566,129),(542,134),(502,132),(505,113),(505,84)])
ink([(1097,400),(1104,368),(1094,367),(1106,325),(1130,325),(1139,330),(1120,395)])
for start,end in [((437,339),(481,189)),((495,155),(512,366))]:
    cv.line(matte,start,end,240,3,cv.LINE_AA)
alpha = cv.resize(matte,(400,209),interpolation=cv.INTER_AREA)
boat = np.dstack((master[592:801,455:855],alpha))
webp('boat',boat,95)

# Inverse depth from the model has most of its range in the waves. Lift the skyline,
# keep the sun on the sky plane and grade the shore by distance from the horizon.
d = cv.resize(cv.imread('media/marina/marina-depth.png',0), (w,h), interpolation=cv.INTER_CUBIC)/255.
y,x = np.mgrid[:h,:w]
sky = np.uint8((d < .026)*255)
sky[((x-1255)**2+(y-359)**2 < 224**2) & (d < .073)] = 255
sky[y>642] = 0
sky = cv.GaussianBlur(sky,(7,7),1.6)
depth = np.clip(d**.65 * .84 + .1*(1-sky/255.),0,1)
depth = cv.GaussianBlur(depth,(13,13),3)
water = np.zeros_like(sky)
shore = [(0,645),(480,647),(865,652),(1310,669),(1470,684),(1660,705),(1770,736),
         (1640,769),(1560,788),(1570,810),(1340,866),(0,866)]
cv.fillPoly(water,[np.array(shore,np.int32)],255)
water = cv.GaussianBlur(water,(13,13),3)
# R = inverse depth, G = sea including swash, B = open sky
channels = np.dstack((sky,water,np.uint8(depth*255)))
webp('planes',cv.resize(channels,(908,433),interpolation=cv.INTER_AREA),101)
webp('coast', clean, 87)
webp('coast-compact',cv.resize(clean,(1176,561),interpolation=cv.INTER_AREA),84)

# Printed sheet has a slightly asymmetric horizontal cut.
cards = Path('public/images/art/cards')
cards.mkdir(exist_ok=True)
sheet = cv.imread('media/illustrations/postcards.png')
for i, name in enumerate(['port','kapali','gallery','labour','elliot','rock']):
    x = i%3 * 512 + 12
    y = 22 if i < 3 else 533
    assert cv.imwrite(str(cards / (name+'.webp')),sheet[y:y+488,x:x+488],[cv.IMWRITE_WEBP_QUALITY,72])
