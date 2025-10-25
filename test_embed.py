from unique_barcode_generator import UniqueCodeGenerator
from openpyxl import Workbook
from openpyxl.drawing.image import Image as ExcelImage
from io import BytesIO

# Test with single code
generator = UniqueCodeGenerator(code_type='barcode')

# Generate one code
full_code = "ECRTB0005,12345678,VB-01/01,25-10-2025,25-01-2026,16500,OB123456"

# Generate image
img = generator.generate_barcode_image(full_code)

# Convert to RGB
if img.mode != 'RGB':
    img = img.convert('RGB')

# Save to buffer
img_buffer = BytesIO()
img.save(img_buffer, format='PNG')
img_buffer.seek(0)

# Create Excel file
wb = Workbook()
ws = wb.active
ws['A1'] = "Test Barcode"
ws.row_dimensions[1].height = 60

# Add image
excel_img = ExcelImage(img_buffer)
excel_img.width = 250
excel_img.height = 70
excel_img.anchor = 'B1'
ws.add_image(excel_img)

# Save
wb.save('test_barcode_embed.xlsx')
print("✓ Test file created: test_barcode_embed.xlsx")
print("Open it and check if the barcode image is visible in cell B1")
