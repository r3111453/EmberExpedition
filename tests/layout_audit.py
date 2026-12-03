from playwright.sync_api import sync_playwright
import os
BASE=os.environ.get("EMBER_TEST_URL", "http://localhost:8765/").rstrip("/")+"/"
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w,h in [(1920,1080),(1366,768),(1024,768),(390,844)]:
  page=b.new_page(viewport={'width':w,'height':h}); page.goto(BASE+'index.html'); page.wait_for_timeout(300)
  if page.locator('#createHero').count(): page.locator('#createHero').click(force=True)
  page.wait_for_timeout(300)
  def check(label):
   print(w,label,page.evaluate('''()=>({doc:document.documentElement.scrollWidth-innerWidth,over:[...document.querySelectorAll('.modal,.panel,.detailcontent,.topbar,.rightsection,.itemrow,.manage-row,.inv-card')].filter(e=>e.getClientRects().length&&e.scrollWidth>e.clientWidth+3).map(e=>[e.className,e.scrollWidth-e.clientWidth]).slice(0,8)})'''))
  if page.locator('#modalClose').count(): page.locator('#modalClose').evaluate('e=>e.click()')
  for tab in ['character','inventory','skills','quests','collection','journal','trade']:
   page.locator('[data-tab="'+tab+'"]').first.evaluate('e=>e.click()');check(tab)
  for act in ['shop','tokenShop','forge','gems','chaos','guild','huntPolicy','companions','dungeon','events','progression']:
   page.locator('[data-action="'+act+'"]').first.evaluate('e=>e.click()');check(act)
   if page.locator('#modalClose').count(): page.locator('#modalClose').evaluate('e=>e.click()')
  for path in ['wiki.html','survivors.html','tavern.html']:
   page.goto(BASE+path);check(path)
  page.close()
 b.close()
