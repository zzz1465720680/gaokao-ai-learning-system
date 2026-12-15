"""Optional real-browser smoke test; never treat launch failure as a passed screenshot."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'docs/reviews/navigation-20261006'
OUT.mkdir(parents=True, exist_ok=True)
report = {'passed': False, 'browser': 'Chromium', 'scope': 'navigation desktop smoke', 'screenshots': []}
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])
        page = browser.new_page(viewport={'width': 1440, 'height': 1000})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8768/', wait_until='networkidle')
        for route in ['today', 'courses', 'records']:
            page.locator('#nav [data-page="' + route + '"]').click()
            page.wait_for_function('App.current() === "' + route + '"')
            assert page.locator('#subjectSelect').count() == 0
            assert page.locator('#nav .nav-item').count() == 3
            assert '渲染出错' not in page.locator('#view').inner_text()
            shot = route + '-desktop.png'
            page.screenshot(path=str(OUT / shot), full_page=True)
            report['screenshots'].append(shot)
        assert not errors, errors
        report['passed'] = True
        browser.close()
except Exception as error:
    report['error'] = str(error)
    report['boundary'] = 'No browser/layout/IndexedDB pass is claimed when launch or navigation fails.'
(OUT / 'browser-results.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({key: value for key, value in report.items() if key != 'error'}, ensure_ascii=False))
sys.exit(0 if report['passed'] else 1)
