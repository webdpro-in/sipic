# Plain text from PDF, Word, RTF and HTML files on Linux.
import html, re, subprocess, sys, zipfile
f = sys.argv[1]; e = f.rsplit('.', 1)[-1].lower()
if e == 'pdf': t = subprocess.run(['pdftotext', '-l', '80', '-layout', f, '-'], capture_output=True, timeout=50).stdout.decode('utf8', 'ignore')
elif e == 'docx':
    with zipfile.ZipFile(f) as z:
        i = z.getinfo('word/document.xml')
        if i.file_size > 40_000_000: sys.exit('That document is too large')
        x = z.read(i).decode('utf8', 'ignore')
    t = html.unescape(re.sub(r'<[^>]+>', '', re.sub(r'</w:p>|<w:br/>', '\n', x)))
elif e == 'rtf': t = re.sub(r'[{}]', '', re.sub(r'\\[a-z]+-?\d* ?', '', re.sub(r'\\par[d]?', '\n', open(f, encoding='latin1').read())))
else: t = html.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'(?is)<(script|style)\b.*?</\1>', '', open(f, encoding='utf8', errors='ignore').read())))
sys.stdout.write(re.sub(r'\n{3,}', '\n\n', re.sub(r'[ \t]{2,}', ' ', t)).strip())
