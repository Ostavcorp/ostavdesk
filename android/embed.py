"""Inline web/dist into one HTML page and write EmbeddedPage.java (used by build.sh)."""
import base64, pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent
dist = root.parent / 'web' / 'dist'
out = pathlib.Path(sys.argv[1])
html = (dist / 'index.html').read_text(encoding='utf-8')
html = html.replace('<html lang="pl">', '<html lang="pl" data-preview>')
html = re.sub(r'(?m)^\s*<link rel="(?:icon|apple-touch-icon|manifest)"[^>]+>\s*', '\n', html)
html = html.replace('<link rel="stylesheet" href="./style.css">', '<style>' + (dist / 'style.css').read_text(encoding='utf-8') + '</style>')
for script in ('calc.js', 'domain.js', 'cloud.js', 'app.js'):
    html = html.replace(f'<script defer src="./{script}"></script>', '')
    html = html.replace('</body>', '<script>' + (dist / script).read_text(encoding='utf-8') + '</script></body>')
data = base64.b64encode(html.encode('utf-8')).decode()
lines = ['package com.ostavcorp.ostavdesk;', 'final class EmbeddedPage {', '    static String html() {', '        StringBuilder data = new StringBuilder();']
lines += [f'        data.append("{data[i:i+8000]}");' for i in range(0, len(data), 8000)]
lines += ['        return new String(android.util.Base64.decode(data.toString(), android.util.Base64.DEFAULT), java.nio.charset.StandardCharsets.UTF_8);', '    }', '}']
out.write_text('\n'.join(lines), encoding='utf-8')
