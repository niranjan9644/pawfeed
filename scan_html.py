import re

with open(r'c:\Users\vanga\Downloads\pawfeed00.html', 'r', encoding='utf-8') as f:
    content = f.read()

print("--- Screens, Tabs, and Modals ---")
# Find all divs with id containing 'Screen', 'Tab', 'Modal', 'Panel', 'Page'
divs = re.findall(r'<div\s+[^>]*id="([^"]+)"[^>]*class="([^"]+)"', content)
for id_val, class_val in divs:
    if any(k in id_val.lower() or k in class_val.lower() for k in ['screen', 'tab', 'modal', 'panel', 'page']):
        print(f"ID: {id_val:<25} | Class: {class_val}")

print("\n--- All Element IDs ---")
all_ids = re.findall(r'id="([^"]+)"', content)
for i in sorted(list(set(all_ids))):
    print(i)
