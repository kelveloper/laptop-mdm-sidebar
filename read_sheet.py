from google.oauth2 import service_account
from googleapiclient.discovery import build

SCOPES = ['https://www.googleapis.com/auth/spreadsheets.readonly']
CREDS_FILE = 'laptop-inventory-488605-571e1af6af37.json'
SPREADSHEET_ID = '12MOlTf0MHot0MJr0aMZdkGrblPniL4jLWguVMT35yv0'

creds = service_account.Credentials.from_service_account_file(CREDS_FILE, scopes=SCOPES)
service = build('sheets', 'v4', credentials=creds)
sheet = service.spreadsheets()

# Get all sheet names first
spreadsheet = sheet.get(spreadsheetId=SPREADSHEET_ID).execute()
sheets = spreadsheet.get('sheets', [])

for s in sheets:
    title = s['properties']['title']
    print(f"\n{'='*60}")
    print(f"Sheet: {title}")
    print('='*60)

    result = sheet.values().get(
        spreadsheetId=SPREADSHEET_ID,
        range=f"'{title}'!A1:Z100"
    ).execute()

    rows = result.get('values', [])
    if not rows:
        print("(empty)")
    else:
        for row in rows:
            print('\t'.join(str(cell) for cell in row))
