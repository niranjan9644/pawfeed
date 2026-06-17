with open(r'c:\Users\vanga\Downloads\pawfeed00.html', 'r', encoding='utf-8') as f:
    lines = f.readlines()

print("Script lines 6545 to 6600:")
for i in range(6544, min(6600, len(lines))):
    print(f"{i+1}: {lines[i].strip()[:120]}")

print("\nChecking for large variables in the script...")
import re
content = "".join(lines[6544:24280])
# Find variable declarations like 'const xxx = [' or 'let xxx = {'
vars_found = re.findall(r'(const|let|var)\s+([a-zA-Z0-9_]+)\s*=\s*([\[\{])', content)
for decl, var_name, bracket in vars_found:
    # Find position of declaration
    pos = content.find(var_name)
    snippet = content[pos:pos+200].replace('\n', ' ')
    print(f"Var: {var_name} (starts with {bracket}) | Snippet: {snippet[:100]}...")
