import re
import json

with open(r'c:\Users\vanga\Downloads\pawfeed00.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Let's extract the recipeDB string.
# It starts with 'const recipeDB = {' and ends with some closing structure.
# Since it's large, let's locate it using index search
start_idx = content.find('const recipeDB =')
if start_idx != -1:
    print("Found recipeDB start at index:", start_idx)
    # Let's find where the corresponding closing brace is, or let's use a simple regex matching JS object syntax.
    # Actually, we can write a python parser that tracks brace balance to extract the exact JS object.
    brace_count = 0
    in_string = False
    string_char = ''
    end_idx = -1
    
    # scan starting from the '{' of 'recipeDB = {'
    search_start = content.find('{', start_idx)
    for i in range(search_start, len(content)):
        char = content[i]
        
        # Handle string literals to avoid counting braces inside strings
        if char in ["'", '"', '`']:
            if not in_string:
                in_string = True
                string_char = char
            elif string_char == char:
                # Check for escaped quote
                if content[i-1] != '\\':
                    in_string = False
        
        if not in_string:
            if char == '{':
                brace_count += 1
            elif char == '}':
                brace_count -= 1
                if brace_count == 0:
                    end_idx = i + 1
                    break
                    
    if end_idx != -1:
        js_object_str = content[search_start:end_idx]
        print("Extracted recipeDB string, length:", len(js_object_str))
        # Save raw string to inspect
        with open('recipeDB_raw.js', 'w', encoding='utf-8') as out:
            out.write(js_object_str)
            
        # Let's convert this JS object to valid JSON. In JS, keys might not be quoted.
        # We can use a simple python engine or Node to evaluate it and dump as JSON.
        # Let's run a small node execution to evaluate the JS object and print it as JSON! That's 100% accurate.
        
else:
    print("Could not find recipeDB")
