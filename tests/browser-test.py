"""Optional Chromium smoke test (requires Python Playwright and a local browser)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent.parent
url=(root/'index.html').as_uri()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox'])
    for viewport in [{'width':1280,'height':1000},{'width':390,'height':844}]:
        page=browser.new_page(viewport=viewport)
        external=[]; exceptions=[]
        page.on('request', lambda r: external.append(r.url) if r.url.startswith(('https://','http://')) else None)
        page.on('pageerror',lambda e:exceptions.append(str(e)))
        page.goto(url)
        page.locator('#analyze').click()
        assert 'ألصق' in page.locator('#error').inner_text()
        page.locator('#demo').click()
        page.locator('#analyze').click()
        assert page.locator('#results').is_visible()
        assert '%' in page.locator('#score').inner_text()
        assert 'CRM' in page.locator('#gaps').inner_text() or 'إدارة علاقات العملاء' in page.locator('#gaps').inner_text()
        assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        assert not external and not exceptions, (external,exceptions)
        if viewport['width']==390:
            page.screenshot(path=str(root/'preview-mobile.png'),full_page=True)
        page.locator('#cv').fill('<script>alert(1)</script>')
        page.locator('#manual').fill('<img src=x onerror=alert(1)>')
        page.locator('#analyze').click()
        assert '<img src=x onerror=alert(1)>' in page.locator('#gaps').inner_text()
        assert page.locator('#gaps img').count()==0
        page.locator('#clear').click()
        assert page.locator('#cv').input_value()=='' and not page.locator('#results').is_visible()
        assert not external and not exceptions
        print('PASS', viewport,'empty/demo/matching/reset, no overflow, no network, literal markup')
        page.close()
    browser.close()
