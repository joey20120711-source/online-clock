# 生成应用图标：青->蓝渐变圆角方块 + 白色时钟
from PIL import Image, ImageDraw

S = 1024
M = 24  # 外留白
R = 210  # 圆角半径
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))

c1 = (0x5E, 0xEA, 0xD4)
c2 = (0x7D, 0xD3, 0xFC)
grad = Image.new("RGBA", (S, S))
gd = grad.load()
for y in range(S):
    for x in range(S):
        t = (x + y) / (2 * S)
        gd[x, y] = (
            int(c1[0] + (c2[0] - c1[0]) * t),
            int(c1[1] + (c2[1] - c1[1]) * t),
            int(c1[2] + (c2[2] - c1[2]) * t),
            255,
        )

mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([M, M, S - M, S - M], radius=R, fill=255)
img.paste(grad, (0, 0), mask)

d = ImageDraw.Draw(img)
d.rounded_rectangle([M + 10, M + 10, S - M - 10, S - M - 10], radius=R - 10,
                    outline=(255, 255, 255, 60), width=8)

cx = cy = S // 2
ring_r = 330
d.ellipse([cx - ring_r, cy - ring_r, cx + ring_r, cy + ring_r],
          outline=(255, 255, 255, 255), width=64)

u = 41.25
p12 = (cx, cy - 7 * u)
center = (cx, cy)
p2 = (cx + 3 * u, cy + 2 * u)
d.line([p12, center, p2], fill=(255, 255, 255, 255), width=64, joint="curve")
d.ellipse([cx - 3 * u, cx - 3 * u, cx + 3 * u, cx + 3 * u], fill=(255, 255, 255, 255))
d.ellipse([cx - 46, cy - 46, cx + 46, cy + 46], fill=(255, 255, 255, 255))

sizes = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
img.save(r"C:\Users\Administrator\Documents\deepseek-harness\default-workspace\clocknative\icon.ico",
         format="ICO", sizes=sizes)
print("icon.ico written, sizes:", sizes)
