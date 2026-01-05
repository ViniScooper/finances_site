import pdfplumber

pdf_path = "../itau_extrato_112025.pdf"

try:
    with pdfplumber.open(pdf_path) as pdf:
        print(f"Total pages: {len(pdf.pages)}")
        for i, page in enumerate(pdf.pages):
            print(f"--- Page {i+1} ---")
            
            # Tentar extrair tabelas
            tables = page.extract_tables()
            if tables:
                print("Tables found:")
                for table in tables:
                    for row in table[:5]: # Print first 5 rows of each table
                        print(row)
            else:
                print("No structured tables found. Extracting text:")
                print(page.extract_text()[:500]) # Print first 500 chars of text
except Exception as e:
    print(f"Error reading PDF: {e}")
