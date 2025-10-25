'''
Main script to generate unique barcodes or QR codes
Run this file to generate codes for your products
'''

from unique_barcode_generator import UniqueCodeGenerator
from datetime import datetime
import sys


# Your 18 product codes
codes = [
    "ECRTB0005", "ECRTB0004", "ECRTB0001", "ECRSE0036", 
    "ECRME0067", "ECRME0045", "ECRME0044", "ECRME0016", 
    "ECRME0005", "ECRME0002", "ECREL0035", "ECRBT0008", 
    "ECRBT0001", "ECRBT0002", "ECRBT0003", "ECRBT0004", 
    "ECRBT0006", "ECRBT0007"
]

# Corresponding quantities
quantities = [
    16500, 12000, 12000, 12000, 80000, 10000, 500, 10000, 
    500, 7000, 700000, 1300000, 2400000, 1600000, 2600000, 
    1400000, 1800000, 90000
]


def batch_generation_mode():
    """Original batch generation feature"""
    print("="*80)
    print("BATCH CODE GENERATION MODE")
    print("="*80)
    print()

    # Ask user to choose code type
    print("Choose code type:")
    print("1. Barcode (Code 128)")
    print("2. QR Code")
    print()

    choice = input("Enter choice (1 or 2) [default: 1]: ").strip() or "1"

    if choice == "2":
        code_type = "qrcode"
        print("\n✓ Selected: QR Code")
    else:
        code_type = "barcode"
        print("\n✓ Selected: Barcode (Code 128)")

    print()

    # Initialize generator with selected type
    generator = UniqueCodeGenerator(
        db_path='barcode_database.db',
        code_type=code_type
    )

    # Show database stats
    stats = generator.get_database_stats()
    print(f"Database Stats:")
    print(f"  - Total codes generated (all time): {stats['total']}")
    print(f"  - Barcodes: {stats['by_type'].get('barcode', 0)}")
    print(f"  - QR Codes: {stats['by_type'].get('qrcode', 0)}")
    print(f"  - Generated in last 24h: {stats['last_24h']}")
    print()

    # Generate unique codes
    session_id = f"session_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    results = generator.generate_batch(codes, quantities, session_id=session_id)

    print()

    # Export to Excel
    print("\nExporting to Excel...")
    excel_filename = f"unique_{'qr' if code_type == 'qrcode' else 'bar'}codes_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
    generator.export_to_excel(excel_filename)

    # Export to CSV
    print("\nExporting to CSV...")
    csv_filename = f"unique_{'qr' if code_type == 'qrcode' else 'bar'}codes_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    generator.export_to_csv(csv_filename)

    # Save individual images
    print("\nSaving code images...")
    image_folder = f"{'qr' if code_type == 'qrcode' else 'bar'}code_images_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    generator.save_individual_images(image_folder)

    # Export full database logs
    print("\nExporting database logs...")
    generator.export_database_logs("generation_logs.csv")

    print()
    print("="*80)
    print("COMPLETE!")
    print("="*80)
    print(f"\nGenerated {len(results)} unique codes")
    print(f"Code type: {'QR Code' if code_type == 'qrcode' else 'Barcode (Code 128)'}")
    print()
    print("Files created:")
    print(f"  ✓ {excel_filename}")
    print(f"  ✓ {csv_filename}")
    print(f"  ✓ {image_folder}/ (folder with PNG files)")
    print(f"  ✓ barcode_database.db (SQLite database)")
    print(f"  ✓ generation_logs.csv (all generation history)")
    print()
    print("Database ensures NO DUPLICATES across all sessions!")
    print()


def custom_code_generation_mode():
    """New feature: Generate code from custom PackBarcode string"""
    print("="*80)
    print("CUSTOM PACK BARCODE GENERATION MODE")
    print("="*80)
    print()

    # Ask user to choose code type
    print("Choose code type:")
    print("1. Barcode (Code 128)")
    print("2. QR Code")
    print()

    choice = input("Enter choice (1 or 2) [default: 1]: ").strip() or "1"

    if choice == "2":
        code_type = "qrcode"
        print("\n✓ Selected: QR Code")
    else:
        code_type = "barcode"
        print("\n✓ Selected: Barcode (Code 128)")

    print()

    # Initialize generator
    generator = UniqueCodeGenerator(
        db_path='barcode_database.db',
        code_type=code_type
    )

    # Show database stats
    stats = generator.get_database_stats()
    print(f"Database Stats:")
    print(f"  - Total codes in database: {stats['total']}")
    print(f"  - Barcodes: {stats['by_type'].get('barcode', 0)}")
    print(f"  - QR Codes: {stats['by_type'].get('qrcode', 0)}")
    print()

    while True:
        # Get custom PackBarcode from user
        print("Enter your PackBarcode string (7 fields separated by commas):")
        print("Format: ProductCode,VendorCode,VendorBatch,MfgDate,ExpDate,Quantity,OuterBox")
        print("Example: ECRTB0005,12345678,VB-01/01,25-10-2025,25-01-2026,16500,OB123456")
        print("(or type 'back' to return to main menu)")
        print()
        
        pack_barcode = input("PackBarcode: ").strip()

        if pack_barcode.lower() == 'back':
            print("\nReturning to main menu...")
            return

        if not pack_barcode:
            print("❌ Error: PackBarcode cannot be empty!")
            continue

        print()
        print(f"Processing: {pack_barcode}")
        print("="*80)

        # Generate from custom packbarcode
        result = generator.generate_from_custom_packbarcode(pack_barcode, save_image=True)

        if result:
            print()
            print("="*80)
            print("SUCCESS!")
            print("="*80)
            print(f"✓ {code_type.upper()} generated successfully")
            print(f"✓ PackBarcode: {result['full_code']}")
            print(f"✓ Product Code: {result['code']}")
            print(f"✓ Vendor Code: {result['vendor_code']}")
            print(f"✓ Vendor Batch: {result['vendor_batch']}")
            print(f"✓ Mfg Date: {result['mfg_date']}")
            print(f"✓ Exp Date: {result['exp_date']}")
            print(f"✓ Quantity: {result['quantity']}")
            print(f"✓ Outer Box: {result['outer_box']}")
            if 'image_filename' in result:
                print(f"✓ Image File: {result['image_filename']}")
            print()
            print("This code is now saved in the database and guaranteed to be unique!")
            print("You can scan the generated image with any barcode/QR scanner!")
            print()
            
            # Ask if user wants to export
            export_choice = input("Export to Excel? (y/n) [default: n]: ").strip().lower()
            if export_choice == 'y':
                excel_filename = f"custom_{code_type}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
                generator.export_to_excel(excel_filename)
                print(f"✓ Exported to {excel_filename}")
        else:
            print()
            print("="*80)
            print("FAILED - Code was not generated")
            print("="*80)
        
        print()
        # Ask if user wants to generate another
        continue_choice = input("Generate another code? (y/n) [default: y]: ").strip().lower()
        if continue_choice == 'n':
            print("\nReturning to main menu...")
            break
        print()


def main():
    while True:
        print("="*80)
        print("UNIQUE PACK CODE GENERATOR")
        print("="*80)
        print()

        print("Select Mode:")
        print("1. Batch Generation (Generate codes for predefined products)")
        print("2. Custom PackBarcode (Enter your own unique PackBarcode)")
        print("3. Exit")
        print()

        mode = input("Enter mode (1, 2, or 3) [default: 1]: ").strip() or "1"
        print()

        if mode == "3":
            print("="*80)
            print("Thank you for using Unique Pack Code Generator!")
            print("="*80)
            print("Goodbye! 👋")
            sys.exit(0)
        elif mode == "2":
            custom_code_generation_mode()
        else:
            batch_generation_mode()
        
        # Ask if user wants to continue after completing an operation
        print()
        continue_choice = input("Return to main menu? (y/n) [default: y]: ").strip().lower()
        if continue_choice == 'n':
            print()
            print("="*80)
            print("Thank you for using Unique Pack Code Generator!")
            print("="*80)
            print("Goodbye! 👋")
            sys.exit(0)
        print("\n")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n\n" + "="*80)
        print("Program interrupted by user")
        print("="*80)
        print("Goodbye! 👋")
        sys.exit(0)
