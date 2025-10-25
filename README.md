# Unique Barcode/QR Code Generator

Complete Python project for generating unique pack barcodes or QR codes with SQLite database tracking to prevent duplicates.

## Features

✓ **Dual Code Type Support**
- Generate Code 128 Barcodes
- Generate QR Codes
- User can choose type at runtime

✓ **Database Tracking**
- SQLite database stores ALL generated codes
- Prevents duplicates across all sessions
- Complete audit trail with timestamps
- Query generation history

✓ **7-Field Format**
```
CODE,VendorCode,VendorBatch,MfgDate,ExpDate,Quantity,OuterBox
```

✓ **Multiple Export Formats**
- Excel with embedded images
- CSV data export
- Individual PNG files
- Database logs export

✓ **Guaranteed Uniqueness**
- Random vendor codes (8 digits)
- Unique batch numbers (VB-XX/YY)
- Manufacturing/Expiry dates
- Unique outer box numbers (OBXXXXXX)
- Database prevents any duplicates

## Installation

### Step 1: Create Project Folder

```bash
mkdir barcode-python
cd barcode-python
```

### Step 2: Create Virtual Environment

```bash
# Windows
python -m venv venv
venv\Scripts\activate

# Mac/Linux
python3 -m venv venv
source venv/bin/activate
```

### Step 3: Install Requirements

```bash
pip install -r requirements.txt
```

Required packages:
- python-barcode
- qrcode[pil]
- Pillow
- openpyxl
- pandas

## Usage

### Basic Usage

```bash
python main.py
```

The script will:
1. Ask you to choose between Barcode or QR Code
2. Show database statistics
3. Generate 18 unique codes for your products
4. Export to Excel, CSV, and PNG files
5. Log everything to SQLite database

### Example Session

```
================================================================================
UNIQUE PACK CODE GENERATOR
================================================================================

Choose code type:
1. Barcode (Code 128)
2. QR Code

Enter choice (1 or 2) [default: 1]: 1

✓ Selected: Barcode (Code 128)

✓ Database initialized: barcode_database.db
Database Stats:
  - Total codes generated (all time): 0
  - Barcodes: 0
  - QR Codes: 0
  - Generated in last 24h: 0

Generating 18 unique Barcodes...
================================================================================
[1/18] ECRTB0005,44075496,VB-05/09,14-09-2025,13-12-2025,16500,OB730303
[2/18] ECRTB0004,78338377,VB-80/88,28-08-2025,29-09-2025,12000,OB435828
...
================================================================================
✓ Successfully generated 18 unique Barcodes
✓ Total codes in database: 18

COMPLETE!
```

## Project Structure

```
barcode-python/
│
├── venv/                              # Virtual environment
├── unique_barcode_generator.py        # Main generator class
├── main.py                            # Script to run
├── requirements.txt                   # Python dependencies
├── README.md                          # This file
│
├── barcode_database.db                # SQLite database (created on first run)
├── generation_logs.csv                # Full generation history
│
├── unique_barcodes_YYYYMMDD_HHMMSS.xlsx   # Excel output
├── unique_barcodes_YYYYMMDD_HHMMSS.csv    # CSV output
└── barcode_images_YYYYMMDD_HHMMSS/         # Folder with PNG files
    ├── ECRTB0005_OB730303_barcode.png
    ├── ECRTB0004_OB435828_barcode.png
    └── ...
```

## Customization

### Change Product Codes

Edit `main.py` and modify the `codes` and `quantities` lists:

```python
codes = [
    "YOUR_CODE_1",
    "YOUR_CODE_2",
    # ... add more
]

quantities = [
    1000,
    2000,
    # ... corresponding quantities
]
```

### Change Date Ranges

In `unique_barcode_generator.py`, modify `generate_dates()`:

```python
def generate_dates(self, mfg_days_ago=60, exp_days_min=30, exp_days_max=180):
    # Customize these values
    # mfg_days_ago: how many days back for manufacturing date
    # exp_days_min/max: expiry offset range
```

### Use Different Database

```python
generator = UniqueCodeGenerator(
    db_path='my_custom_database.db',
    code_type='barcode'
)
```

## Database Schema

### Table: generated_codes

| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| product_code | TEXT | Product code (e.g., ECRTB0005) |
| vendor_code | TEXT | 8-digit vendor code |
| vendor_batch | TEXT | Batch number (VB-XX/YY) |
| mfg_date | TEXT | Manufacturing date (DD-MM-YYYY) |
| exp_date | TEXT | Expiry date (DD-MM-YYYY) |
| quantity | INTEGER | Product quantity |
| outer_box | TEXT | Outer box number (OBXXXXXX) |
| full_code | TEXT | Complete formatted code (UNIQUE) |
| code_type | TEXT | 'barcode' or 'qrcode' |
| generated_at | TIMESTAMP | When code was generated |
| session_id | TEXT | Session identifier |

## API Usage

### Generate Barcodes

```python
from unique_barcode_generator import UniqueCodeGenerator

# Initialize
generator = UniqueCodeGenerator(code_type='barcode')

# Generate batch
codes = ["PROD001", "PROD002"]
quantities = [1000, 2000]
results = generator.generate_batch(codes, quantities)

# Export
generator.export_to_excel("output.xlsx")
generator.export_to_csv("output.csv")
generator.save_individual_images("images/")
```

### Generate QR Codes

```python
# Just change code_type
generator = UniqueCodeGenerator(code_type='qrcode')
results = generator.generate_batch(codes, quantities)
generator.export_to_excel("qrcodes.xlsx")
```

### Check Database Stats

```python
stats = generator.get_database_stats()
print(f"Total: {stats['total']}")
print(f"Barcodes: {stats['by_type']['barcode']}")
print(f"QR Codes: {stats['by_type']['qrcode']}")
```

### Export All Logs

```python
generator.export_database_logs("all_logs.csv")
```

## Database Querying

### Using SQLite CLI

```bash
sqlite3 barcode_database.db

# View all codes
SELECT * FROM generated_codes;

# Count by type
SELECT code_type, COUNT(*) FROM generated_codes GROUP BY code_type;

# Recent generations
SELECT * FROM generated_codes 
WHERE generated_at > datetime('now', '-7 days')
ORDER BY generated_at DESC;

# Search specific product
SELECT * FROM generated_codes WHERE product_code = 'ECRTB0005';
```

### Using Python

```python
import sqlite3

conn = sqlite3.connect('barcode_database.db')
cursor = conn.cursor()

# Check if code exists
cursor.execute(
    'SELECT * FROM generated_codes WHERE full_code = ?',
    ('ECRTB0005,12345678,VB-01/01,01-01-2025,01-06-2025,1000,OB123456',)
)
result = cursor.fetchone()

if result:
    print("Code exists in database!")
else:
    print("Code is unique")

conn.close()
```

## Troubleshooting

### Issue: "No module named 'barcode'"

```bash
pip install python-barcode qrcode[pil] Pillow openpyxl pandas
```

### Issue: Database locked

Close any programs that might have the database open (DB Browser, Excel with CSV, etc.)

### Issue: Images not appearing in Excel

- Ensure Pillow is installed: `pip install Pillow`
- Check Excel version supports images (2007+)
- Try opening with LibreOffice Calc

### Issue: "Could not generate unique code"

This means after 1000 attempts, no unique combination was found (extremely rare).
- Clear some old entries from database
- Or expand the randomization ranges

## Advanced Features

### Integrate with Inventory System

```python
def add_to_inventory(barcode_string):
    fields = barcode_string.split(',')

    # Check if already in inventory
    if check_inventory_exists(barcode_string):
        return {"error": "Duplicate - already in inventory"}

    # Add to inventory
    inventory_entry = {
        'code': fields[0],
        'vendor': fields[1],
        'batch': fields[2],
        'mfg_date': fields[3],
        'exp_date': fields[4],
        'quantity': fields[5],
        'box': fields[6]
    }

    save_to_inventory(inventory_entry)
    return {"success": True}
```

### Automated Daily Generation

```python
import schedule
import time

def daily_generation():
    generator = UniqueCodeGenerator(code_type='barcode')
    # Load today's orders from your system
    codes, quantities = load_daily_orders()
    generator.generate_batch(codes, quantities)
    generator.export_to_excel(f"daily_{date.today()}.xlsx")

schedule.every().day.at("08:00").do(daily_generation)

while True:
    schedule.run_pending()
    time.sleep(60)
```

## License

Open source - use freely for your projects.

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review the code comments
3. Test with small batches first
