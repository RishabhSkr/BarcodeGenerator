'''
Enhanced Unique Pack Barcode/QR Code Generator with Database Tracking
====================================================================
Generates unique 7-field barcodes/QR codes with SQLite database tracking.

Features:
- Generate both Code 128 barcodes and QR codes
- SQLite database for permanent duplicate prevention
- Export to Excel with images
- Export to CSV
- Individual image files
- Complete audit trail

Requirements:
pip install python-barcode qrcode[pil] Pillow openpyxl pandas
'''

import os
import sqlite3
import random
from datetime import datetime, timedelta
from barcode import Code128
from barcode.writer import ImageWriter
import qrcode
from openpyxl import Workbook
from openpyxl.drawing.image import Image as ExcelImage
from openpyxl.styles import Font, PatternFill, Alignment
from io import BytesIO
from PIL import Image

class UniqueCodeGenerator:
    '''Generate unique pack barcodes/QR codes with database tracking'''

    def __init__(self, db_path='barcode_database.db', code_type='barcode'):
        self.db_path = db_path
        self.code_type = code_type.lower()
        self.generated_details = []
        self.init_database()

    def init_database(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()

        cursor.execute('''
            CREATE TABLE IF NOT EXISTS generated_codes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_code TEXT NOT NULL,
                vendor_code TEXT NOT NULL,
                vendor_batch TEXT NOT NULL,
                mfg_date TEXT NOT NULL,
                exp_date TEXT NOT NULL,
                quantity INTEGER NOT NULL,
                outer_box TEXT NOT NULL,
                full_code TEXT UNIQUE NOT NULL,
                code_type TEXT NOT NULL,
                generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                session_id TEXT
            )
        ''')

        cursor.execute('''
            CREATE INDEX IF NOT EXISTS idx_full_code 
            ON generated_codes(full_code)
        ''')

        cursor.execute('''
            CREATE INDEX IF NOT EXISTS idx_generated_at 
            ON generated_codes(generated_at)
        ''')

        conn.commit()
        conn.close()
        print(f"✓ Database initialized: {self.db_path}")

    def check_code_exists(self, full_code):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('SELECT COUNT(*) FROM generated_codes WHERE full_code = ?', (full_code,))
        exists = cursor.fetchone()[0] > 0
        conn.close()
        return exists

    def save_to_database(self, details):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        try:
            cursor.execute('''
                INSERT INTO generated_codes (
                    product_code, vendor_code, vendor_batch,
                    mfg_date, exp_date, quantity, outer_box,
                    full_code, code_type, session_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                details['code'],
                details['vendor_code'],
                details['vendor_batch'],
                details['mfg_date'],
                details['exp_date'],
                details['quantity'],
                details['outer_box'],
                details['full_code'],
                self.code_type,
                details.get('session_id', 'manual')
            ))
            conn.commit()
            return True
        except sqlite3.IntegrityError:
            return False
        finally:
            conn.close()

    def get_total_generated_count(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        cursor.execute('SELECT COUNT(*) FROM generated_codes')
        count = cursor.fetchone()[0]
        conn.close()
        return count

    def generate_vendor_code(self):
        return f"{random.randint(10000000, 99999999)}"

    def generate_vendor_batch(self):
        batch_num = random.randint(1, 99)
        sub_num = random.randint(1, 99)
        return f"VB-{batch_num:02d}/{sub_num:02d}"

    def generate_dates(self, mfg_days_ago=60, exp_days_min=30, exp_days_max=180):
        mfg_date = datetime.now() - timedelta(days=random.randint(0, mfg_days_ago))
        exp_date = mfg_date + timedelta(days=random.randint(exp_days_min, exp_days_max))
        return mfg_date.strftime("%d-%m-%Y"), exp_date.strftime("%d-%m-%Y")

    def generate_outer_box_number(self):
        return f"OB{random.randint(100000, 999999)}"
    def generate_from_custom_packbarcode(self, pack_barcode_string, save_image=True):
        """
        Generate barcode/QR code from custom PackBarcode string
        Checks uniqueness and stores in database
        
        Args:
            pack_barcode_string: Full barcode string like "ECRTB0005,12345678,VB-01/01,25-10-2025,25-01-2026,16500,OB123456"
            save_image: Whether to save individual image file
            
        Returns:
            dict: Details of generated code or None if duplicate
        """
        # Check if this code already exists
        if self.check_code_exists(pack_barcode_string):
            print(f"❌ ERROR: This PackBarcode already exists in database!")
            print(f"   PackBarcode: {pack_barcode_string}")
            return None
        
        # Parse the pack_barcode_string
        try:
            parts = pack_barcode_string.split(',')
            if len(parts) != 7:
                raise ValueError(f"PackBarcode must have exactly 7 fields separated by commas. Found {len(parts)} fields.")
            
            code, vendor_code, vendor_batch, mfg_date, exp_date, quantity, outer_box = parts
            
            # Create details dictionary
            details = {
                'code': code.strip(),
                'vendor_code': vendor_code.strip(),
                'vendor_batch': vendor_batch.strip(),
                'mfg_date': mfg_date.strip(),
                'exp_date': exp_date.strip(),
                'quantity': int(quantity.strip()),
                'outer_box': outer_box.strip(),
                'full_code': pack_barcode_string,
                'code_type': self.code_type,
                'generated_at': datetime.now().isoformat(),
                'session_id': 'custom_input'
            }
            
            # Save to database
            if self.save_to_database(details):
                self.generated_details.append(details)
                
                # Generate and save image if requested
                if save_image:
                    img = self.generate_code_image(pack_barcode_string)
                    timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
                    ext = 'qr' if self.code_type == 'qrcode' else 'barcode'
                    filename = f"custom_{code}_{ext}_{timestamp}.png"
                    img.save(filename)
                    details['image_filename'] = filename
                    print(f"✓ Image saved: {filename}")
                
                return details
            else:
                print(f"❌ ERROR: Failed to save to database (possible duplicate)")
                return None
                
        except ValueError as e:
            print(f"❌ ERROR: Invalid PackBarcode format - {e}")
            return None
        except Exception as e:
            print(f"❌ ERROR: {e}")
            import traceback
            traceback.print_exc()
            return None

    def generate_unique_code(self, code, quantity, max_attempts=1000):
        for attempt in range(max_attempts):
            vendor_code = self.generate_vendor_code()
            vendor_batch = self.generate_vendor_batch()
            mfg_date, exp_date = self.generate_dates()
            outer_box = self.generate_outer_box_number()

            full_code = f"{code},{vendor_code},{vendor_batch},{mfg_date},{exp_date},{quantity},{outer_box}"

            if not self.check_code_exists(full_code):
                details = {
                    'code': code,
                    'vendor_code': vendor_code,
                    'vendor_batch': vendor_batch,
                    'mfg_date': mfg_date,
                    'exp_date': exp_date,
                    'quantity': quantity,
                    'outer_box': outer_box,
                    'full_code': full_code,
                    'code_type': self.code_type,
                    'generated_at': datetime.now().isoformat()
                }

                if self.save_to_database(details):
                    self.generated_details.append(details)
                    return full_code, details

        raise Exception(f"Could not generate unique code after {max_attempts} attempts")

    def generate_barcode_image(self, code_string):
        """Generate Code 128 barcode as PIL Image"""
        code128 = Code128(code_string, writer=ImageWriter())
        buffer = BytesIO()
        code128.write(buffer, options={'write_text': False})  # Set to True if you want text below
        buffer.seek(0)
        img = Image.open(buffer)
        return img

    def generate_qrcode_image(self, code_string):
        """Generate QR code as PIL Image"""
        qr = qrcode.QRCode(
            version=1,
            error_correction=qrcode.constants.ERROR_CORRECT_H,
            box_size=10,
            border=4,
        )
        qr.add_data(code_string)
        qr.make(fit=True)
        img = qr.make_image(fill_color="black", back_color="white")
        # Convert to PIL Image if needed
        if not isinstance(img, Image.Image):
            img = img.convert('RGB')
        return img


    def generate_code_image(self, code_string):
        if self.code_type == 'qrcode':
            return self.generate_qrcode_image(code_string)
        else:
            return self.generate_barcode_image(code_string)

    def generate_batch(self, codes, quantities, session_id=None):
        if len(codes) != len(quantities):
            raise ValueError(f"Codes and quantities must have same length")

        results = []
        code_type_display = "QR Codes" if self.code_type == 'qrcode' else "Barcodes"

        print(f"\nGenerating {len(codes)} unique {code_type_display}...")
        print("="*80)

        for idx, (code, qty) in enumerate(zip(codes, quantities), 1):
            full_code, details = self.generate_unique_code(code, qty)
            if session_id:
                details['session_id'] = session_id
            results.append((full_code, details))
            print(f"[{idx}/{len(codes)}] {full_code}")

        print("="*80)
        print(f"✓ Successfully generated {len(results)} unique {code_type_display}")
        print(f"✓ Total codes in database: {self.get_total_generated_count()}")

        return results

    def export_to_excel(self, output_filename="unique_codes.xlsx"):
        if not self.generated_details:
            print("No codes to export")
            return

        wb = Workbook()
        ws = wb.active
        code_type_display = "QR Codes" if self.code_type == 'qrcode' else "Barcodes"
        ws.title = f"Unique {code_type_display}"

        # Set column widths
        ws.column_dimensions['A'].width = 15
        ws.column_dimensions['B'].width = 12
        ws.column_dimensions['C'].width = 12
        ws.column_dimensions['D'].width = 12
        ws.column_dimensions['E'].width = 12
        ws.column_dimensions['F'].width = 12
        ws.column_dimensions['G'].width = 12
        ws.column_dimensions['H'].width = 60
        ws.column_dimensions['I'].width = 25  # Adjusted for image

        # Headers
        headers = ['Code', 'Vendor Code', 'Vendor Batch', 'Mfg Date', 
                'Exp Date', 'Quantity', 'Outer Box', 'Full Code', f'{code_type_display[:-1]} Image']

        header_fill = PatternFill(start_color="4472C4", end_color="4472C4", fill_type="solid")
        header_font = Font(bold=True, color="FFFFFF")

        for col, header in enumerate(headers, 1):
            cell = ws.cell(row=1, column=col)
            cell.value = header
            cell.fill = header_fill
            cell.font = header_font
            cell.alignment = Alignment(horizontal='center', vertical='center')

        print(f"\nExporting to Excel: {output_filename}")
        print("="*80)

        for idx, details in enumerate(self.generated_details, 2):
            # Write text data
            ws[f'A{idx}'] = details['code']
            ws[f'B{idx}'] = details['vendor_code']
            ws[f'C{idx}'] = details['vendor_batch']
            ws[f'D{idx}'] = details['mfg_date']
            ws[f'E{idx}'] = details['exp_date']
            ws[f'F{idx}'] = details['quantity']
            ws[f'G{idx}'] = details['outer_box']
            ws[f'H{idx}'] = details['full_code']

            try:
                # Generate the actual image
                img = self.generate_code_image(details['full_code'])
                
                # Convert to RGB if necessary (for QR codes)
                if img.mode != 'RGB':
                    img = img.convert('RGB')
                
                # Save to BytesIO buffer as PNG
                img_buffer = BytesIO()
                img.save(img_buffer, format='PNG')
                img_buffer.seek(0)  # Reset buffer position to start

                # Create Excel image from buffer
                excel_img = ExcelImage(img_buffer)

                # Adjust size and row height based on code type
                if self.code_type == 'qrcode':
                    excel_img.width = 120   # Pixels
                    excel_img.height = 120  # Pixels
                    ws.row_dimensions[idx].height = 95  # Excel row height units
                else:  # barcode
                    excel_img.width = 250   # Pixels
                    excel_img.height = 70   # Pixels
                    ws.row_dimensions[idx].height = 55  # Excel row height units

                # Position the image in cell I
                # Calculate cell position (column I = 9th column, 0-indexed = 8)
                excel_img.anchor = f'I{idx}'
                ws.add_image(excel_img)
                
                print(f"[{idx-1}/{len(self.generated_details)}] Embedded {code_type_display[:-1]} for {details['code']}")

            except Exception as e:
                print(f"❌ Error embedding image for {details['code']}: {e}")
                import traceback
                traceback.print_exc()
                ws[f'I{idx}'] = f"Image Error"

        # Save the workbook
        try:
            wb.save(output_filename)
            print("="*80)
            print(f"✓ Successfully exported to {output_filename}")
            print(f"✓ All {code_type_display.lower()} are embedded as scannable images in column I")
        except Exception as e:
            print(f"❌ Error saving Excel file: {e}")
            import traceback
            traceback.print_exc()

    def export_to_csv(self, output_filename="unique_codes.csv"):
        if not self.generated_details:
            print("No codes to export")
            return

        import csv

        with open(output_filename, 'w', newline='') as f:
            # Include ALL fields that exist in generated_details
            writer = csv.DictWriter(f, fieldnames=[
                'code', 'vendor_code', 'vendor_batch', 'mfg_date', 
                'exp_date', 'quantity', 'outer_box', 'full_code', 'code_type',
                'generated_at', 'session_id'  # Added these two fields
            ])
            writer.writeheader()
            writer.writerows(self.generated_details)

        print(f"✓ Exported to {output_filename}")


    def save_individual_images(self, output_folder="code_images"):
        if not self.generated_details:
            print("No codes to save")
            return

        os.makedirs(output_folder, exist_ok=True)
        code_type_display = "QR code" if self.code_type == 'qrcode' else "Barcode"

        print(f"\nSaving {code_type_display} images to {output_folder}/")

        for idx, details in enumerate(self.generated_details, 1):
            try:
                img = self.generate_code_image(details['full_code'])
                ext = 'qr' if self.code_type == 'qrcode' else 'barcode'
                filename = f"{details['code']}_{details['outer_box']}_{ext}.png"
                filepath = os.path.join(output_folder, filename)
                img.save(filepath)
                print(f"[{idx}/{len(self.generated_details)}] Saved {filename}")
            except Exception as e:
                print(f"Error saving {details['code']}: {e}")

        print(f"✓ All images saved to {output_folder}/")

    def get_database_stats(self):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()

        cursor.execute('SELECT COUNT(*) FROM generated_codes')
        total = cursor.fetchone()[0]

        cursor.execute('SELECT code_type, COUNT(*) FROM generated_codes GROUP BY code_type')
        by_type = dict(cursor.fetchall())

        cursor.execute(
            "SELECT COUNT(*) FROM generated_codes WHERE generated_at > datetime('now', '-1 day')"
        )
        last_24h = cursor.fetchone()[0]

        conn.close()

        return {
            'total': total,
            'by_type': by_type,
            'last_24h': last_24h
        }

    def export_database_logs(self, output_filename="generation_logs.csv"):
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()

        cursor.execute('SELECT * FROM generated_codes ORDER BY generated_at DESC')
        rows = cursor.fetchall()

        column_names = [description[0] for description in cursor.description]

        import csv
        with open(output_filename, 'w', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(column_names)
            writer.writerows(rows)

        conn.close()
        print(f"✓ Exported {len(rows)} logs to {output_filename}")
