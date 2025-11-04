import base64
from PIL import Image, ImageDraw

# Create a simple app icon
img = Image.new('RGB', (192, 192), color='#6cb2eb')
draw = ImageDraw.Draw(img)

# Draw a simple "L" for LifeLogger
draw.rectangle([30, 30, 70, 160], fill='white')
draw.rectangle([30, 120, 130, 160], fill='white')

img.save('app/src/main/res/mipmap/ic_launcher.png')
print("Icon created successfully")
