# Prova l'app Brain (brain/) con dati finti: stesso client Supabase finto di Jarvis (mock.js).
# Uso: python3 tools/preview/brain_run.py  → screenshot in /tmp/brain-preview, errori JS stampati a fine giro.
import os
from playwright.sync_api import sync_playwright
root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
mock = open(os.path.join(os.path.dirname(__file__), 'mock.js')).read()
out = os.environ.get('OUT', '/tmp/brain-preview'); os.makedirs(out, exist_ok=True)

def handler(route):
    url = route.request.url
    if 'supabase-js' in url:
        return route.fulfill(status=200, body=mock, headers={'content-type': 'application/javascript'})
    if url.startswith('http://app.test/'):
        p = url[len('http://app.test/'):].split('?')[0] or 'index.html'
        fp = os.path.join(root, p)
        ct = {'js': 'application/javascript', 'css': 'text/css', 'html': 'text/html', 'svg': 'image/svg+xml', 'png': 'image/png', 'webmanifest': 'application/manifest+json'}.get(p.rsplit('.', 1)[-1], 'text/plain')
        if os.path.exists(fp):
            return route.fulfill(status=200, body=open(fp, 'rb').read(), headers={'content-type': ct})
        return route.fulfill(status=404, body='nf')
    if 'fonts.g' in url:
        return route.fulfill(status=200, body='', headers={'content-type': 'text/css'})
    return route.continue_()

errs_all = {}
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, vw, vh, theme in [('mobile', 390, 900, 'light'), ('desktop', 1440, 950, 'light'), ('dark', 1280, 900, 'dark')]:
        pg = b.new_page(viewport={'width': vw, 'height': vh})
        errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.add_init_script("window.__FILTER_SELECT = true; localStorage.setItem('jarvis.themeOverride', JSON.stringify({theme:'%s', until: Date.now()+864e5}));" % theme)
        pg.route('**/*', handler)
        pg.goto('http://app.test/brain/index.html')
        pg.wait_for_timeout(700)
        pg.screenshot(path=f'{out}/{name}-1-note.png')
        # composer stile Keep: titolo + testo, clic fuori = salva
        pg.click('#cBody'); pg.wait_for_timeout(100)
        pg.fill('#cTitle', 'Trattativa affitto')
        pg.fill('#cBody', 'Usare le tecniche di [[Negoziazione]] con il proprietario.\n[ ] chiedere spese condominiali\n[x] vedere la zona')
        pg.screenshot(path=f'{out}/{name}-2-composer.png')
        pg.mouse.click(5, vh - 5); pg.wait_for_timeout(200)
        # apri Negoziazione: deve risultare "Collegata da" Trattativa affitto
        pg.click('.card:has(h3:text-is("Negoziazione"))'); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{out}/{name}-3-sheet.png')
        # modifica con suggerimenti [[
        pg.click('.view p >> nth=0'); pg.wait_for_timeout(100)
        pg.keyboard.press('Control+End'); pg.keyboard.type('\nVedi anche [[Cara'); pg.wait_for_timeout(150)
        pg.screenshot(path=f'{out}/{name}-4-suggest.png')
        pg.keyboard.press('Enter'); pg.wait_for_timeout(100)
        pg.click('[data-a="close"]'); pg.wait_for_timeout(150)
        # pensieri e pulizia
        pg.click('[data-a="tab"][data-id="pensieri"]'); pg.wait_for_timeout(100)
        pg.fill('#thoughtIn', 'Comprare un tappetino per la scrivania'); pg.press('#thoughtIn', 'Enter'); pg.wait_for_timeout(150)
        pg.screenshot(path=f'{out}/{name}-5-pensieri.png')
        pg.click('[data-a="startClean"]'); pg.wait_for_timeout(150)
        pg.screenshot(path=f'{out}/{name}-6-pulizia.png')
        pg.click('[data-a="cl"][data-id="note"]'); pg.wait_for_timeout(100)
        pg.click('[data-a="cl"][data-id="merge"]'); pg.wait_for_timeout(100)
        pg.fill('#pickQ', 'casa'); pg.wait_for_timeout(100)
        pg.screenshot(path=f'{out}/{name}-7-unisci.png')
        pg.click('.picker .res button >> nth=0'); pg.wait_for_timeout(100)
        pg.click('[data-a="cl"][data-id="jarvis"]'); pg.wait_for_timeout(100)
        pg.screenshot(path=f'{out}/{name}-8-fine.png')
        pg.click('button[data-a="endClean"]'); pg.wait_for_timeout(100)
        # ricerca senza accenti
        pg.click('[data-a="tab"][data-id="note"]'); pg.fill('#q', 'citta prova'); pg.wait_for_timeout(250)
        pg.screenshot(path=f'{out}/{name}-9-ricerca.png')
        pg.fill('#q', ''); pg.wait_for_timeout(150)
        # archivio
        pg.click('.card:has-text("Caratteristiche casa")'); pg.wait_for_timeout(150)
        pg.click('[data-a="archive"]'); pg.wait_for_timeout(150)
        pg.click('[data-a="tab"][data-id="archivio"]'); pg.wait_for_timeout(150)
        pg.screenshot(path=f'{out}/{name}-10-archivio.png')
        calls = pg.evaluate('JSON.stringify((window.__calls||[]).map(c => c[0] + (c[1] && c[1].action ? ":" + c[1].action : c[1] ? ":" + c[1] : "")))')
        pending = pg.evaluate("JSON.parse(localStorage.getItem('brain.outbox')||'[]').length")
        errs_all[name] = (errs, calls, pending)
        pg.close()
    b.close()
for k, (e, c, pnd) in errs_all.items():
    print(k, 'errori:', e or 'nessuno', '| outbox in sospeso:', pnd)
    print('  chiamate:', c)
