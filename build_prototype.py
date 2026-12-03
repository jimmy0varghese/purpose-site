import base64
import mimetypes
import re

with open('index.html', encoding='utf-8') as f:
    html = f.read()
with open('css/tokens.css', encoding='utf-8') as f:
    tokens = f.read()
with open('css/styles.css', encoding='utf-8') as f:
    styles = f.read()
with open('js/main.js', encoding='utf-8') as f:
    main_js = f.read()

html = html.replace(
    '<link rel="stylesheet" href="css/tokens.css" />\n<link rel="stylesheet" href="css/styles.css" />',
    f'<style>\n{tokens}\n{styles}\n</style>'
)
html = html.replace(
    '<script src="js/main.js"></script>',
    f'<script>\n{main_js}\n</script>'
)

# Find every referenced local asset path (inside src="...", href="...", or a
# CSS url("...")) and inline it as a base64 data: URI, so the result is one
# file with no external dependencies at all — safe to email, AirDrop, or
# double-click open from disk.
paths = sorted(set(re.findall(r'"(assets/[A-Za-z0-9_\-./]+\.(?:webp|png|jpe?g|svg))"', html)))

total_bytes = 0
for path in paths:
    mime, _ = mimetypes.guess_type(path)
    if mime is None:
        if path.endswith('.webp'):
            mime = 'image/webp'
        else:
            raise SystemExit(f'unknown mime type for {path}')
    with open(path, 'rb') as f:
        data = f.read()
    total_bytes += len(data)
    encoded = base64.b64encode(data).decode('ascii')
    data_uri = f'data:{mime};base64,{encoded}'
    html = html.replace(f'"{path}"', f'"{data_uri}"')

with open('purpose-prototype.html', 'w', encoding='utf-8') as f:
    f.write(html)

print(f'inlined {len(paths)} assets, {total_bytes/1024/1024:.2f} MB raw')
print(f'final file size: {len(html)/1024/1024:.2f} MB')
