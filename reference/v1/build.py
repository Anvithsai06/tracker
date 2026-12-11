from pathlib import Path
def read(name): return Path(name).read_text()
Path('index.html').write_text('''<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>AESTHETIC • Training</title><style>'''+read('theme.css')+'''</style><body><nav></nav><main></main><dialog></dialog><aside role=status></aside><script>'''+ '\n'.join(map(read,['library.js','motion.js','app.js','session.js','reports.js']))+'\nrender()</script></body></html>')
