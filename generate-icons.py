import os
import math
from PIL import Image, ImageDraw

def create_shader_icon(size=512):
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    center = size / 2.0
    radius = size * 0.44
    
    # Outer dark rounded squircle
    for r in range(int(radius), int(radius - size * 0.08), -1):
        alpha = int(255 * (r - (radius - size * 0.08)) / (size * 0.08))
        draw.ellipse([center - r, center - r, center + r, center + r], fill=(12, 16, 28, 255))
    
    # Radial glowing background
    for r in range(int(radius - size * 0.04), 0, -2):
        t = 1.0 - (r / (radius - size * 0.04))
        # Gradient from neon purple to deep cosmic blue
        red = int(20 + 160 * (t ** 1.8))
        green = int(10 + 70 * (t ** 1.5))
        blue = int(45 + 210 * (t ** 1.2))
        draw.ellipse([center - r, center - r, center + r, center + r], fill=(red, green, blue, 255))
        
    # Draw geometric glowing prism triangle
    tri_r = size * 0.26
    points = []
    for i in range(3):
        ang = -math.pi / 2.0 + i * (2.0 * math.pi / 3.0)
        px = center + tri_r * math.cos(ang)
        py = center + tri_r * math.sin(ang) + size * 0.03
        points.append((px, py))
        
    # Outer glow triangle
    for offset in range(12, 0, -2):
        glow_pts = []
        for i in range(3):
            ang = -math.pi / 2.0 + i * (2.0 * math.pi / 3.0)
            px = center + (tri_r + offset) * math.cos(ang)
            py = center + (tri_r + offset) * math.sin(ang) + size * 0.03
            glow_pts.append((px, py))
        draw.polygon(glow_pts, outline=(0, 240, 255, 60))
        
    # Main prism triangle
    draw.polygon(points, fill=(20, 24, 45, 230), outline=(0, 255, 240, 255), width=max(2, int(size * 0.02)))
    
    # Internal spectral light beam
    prism_center_y = center + size * 0.03
    draw.line([center - tri_r * 0.9, prism_center_y + tri_r * 0.4, center, prism_center_y - tri_r * 0.2], fill=(255, 255, 255, 240), width=max(2, int(size * 0.015)))
    
    # Spectral dispersion beams shooting out the right
    colors = [
        (255, 50, 100, 240),  # Red
        (255, 180, 50, 240),  # Orange/Gold
        (50, 255, 180, 240),  # Cyan/Green
        (160, 80, 255, 240)   # Violet
    ]
    for idx, col in enumerate(colors):
        y_spread = (idx - 1.5) * size * 0.06
        draw.line([center, prism_center_y - tri_r * 0.2, center + size * 0.38, prism_center_y + y_spread], fill=col, width=max(2, int(size * 0.012)))
        
    return img

def main():
    icons_dir = os.path.join(os.path.dirname(__file__), 'src-tauri', 'icons')
    os.makedirs(icons_dir, exist_ok=True)
    
    base_img = create_shader_icon(512)
    
    # Save base 512
    base_img.save(os.path.join(icons_dir, 'icon.png'))
    
    # Save sizes
    sizes = {
        '32x32.png': (32, 32),
        '128x128.png': (128, 128),
        '128x128@2x.png': (256, 256),
    }
    
    for name, (w, h) in sizes.items():
        resized = base_img.resize((w, h), Image.Resampling.LANCZOS)
        resized.save(os.path.join(icons_dir, name))
        print(f"[icon] Generated {name}")
        
    # Save icon.ico with multiple resolutions
    ico_sizes = [(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]
    ico_images = [base_img.resize(s, Image.Resampling.LANCZOS) for s in ico_sizes]
    ico_images[0].save(
        os.path.join(icons_dir, 'icon.ico'),
        format='ICO',
        sizes=ico_sizes,
        append_images=ico_images[1:]
    )
    print("[icon] Generated icon.ico")
    
    # Duplicate icon.png to icon.icns for macOS/cross-platform fallback
    base_img.save(os.path.join(icons_dir, 'icon.icns'))
    print("[icon] Generated icon.icns")

if __name__ == '__main__':
    main()
