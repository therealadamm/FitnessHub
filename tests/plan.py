"""Checks the weekly plan, old data, calorie steps and rep targets. Run: python3 tests/plan.py (needs playwright and Chrome)"""
import datetime, json, os, re, sys, threading, functools, http.server
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = sys.argv[1] if len(sys.argv) > 1 else None
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/index.html'
EX = {k: {'kg': 9, 'last': []} for k in ['squat', 'press', 'row', 'ohp', 'rdl', 'curl']}
def state(**k):
    s = dict(v=5, hidden=[], day='', tab='today', done={}, log={}, cardio={}, weights=[{'d': '2027-01-01', 'kg': 42.3}], food={}, sick={}, addon='roti', ex=EX,
             settings=dict(lift=[3, 6], cardio=[0, 6], kcal=2200, kcalAt='', maxKg=9, target=49.5, remind=True, remindAt='20:30'))
    s.update(k); return s
errors = []
PAGE = open(f'{ROOT}/index.html', encoding='utf-8').read()
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
    def open_(day, s, shot=None, at='19:45'):
        for c in b.contexts: c.close()
        c = b.new_context(viewport={'width': 360, 'height': 800}, device_scale_factor=2, timezone_id='Asia/Kuala_Lumpur')
        pg = c.new_page(); pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.route('**/index.html', lambda r: r.fulfill(content_type='text/html', body=PAGE.replace('function finish(){', 'window.T=c=>eval(c);function finish(){')))  # lets the checks look inside the app
        if not SHOTS: pg.route('**/world.js', lambda r: r.abort())  # the 3D rooms are slow without a graphics card
        pg.clock.set_fixed_time(f'{day}T{at}:00+08:00')
        if s: pg.add_init_script(f"if(!localStorage.getItem('naik-v1'))localStorage.setItem('naik-v1',{json.dumps(json.dumps(s))})")
        pg.goto(URL); pg.wait_for_selector('#view .card')
        assert pg.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'page scrolls sideways'
        if shot and SHOTS: pg.wait_for_timeout(1500); pg.screenshot(path=f'{SHOTS}/{shot}.png', full_page=True)
        return pg
    ask = lambda pg, code: pg.evaluate('c=>T(c)', code)
    text = lambda pg: pg.inner_text('#view')
    saved = lambda pg: json.loads(pg.evaluate("localStorage.getItem('naik-v1')"))
    week = lambda pg: pg.eval_on_selector_all('.wk .d', "e=>e.map(x=>x.getAttribute('aria-label'))")

    # Old data keeps its history and gets the new plan
    old = state(v=4, done={'2026-12-29': 6}, food={'2026-12-30': {'meals': {'b': ['oats']}, 'addons': [], 't': 350, 'g': 2400}})
    old['settings'] = dict(lift=[0, 2, 4], cardio=[5, 6], ramadan=False, target=49.5, remind=True, remindAt='21:00')
    pg = open_('2027-01-04', old, 'monday'); s = saved(pg)
    assert s['v'] == 5 and s['done'] == old['done'] and s['weights'] == old['weights'] and s['food']['2026-12-30']['t'] == 350
    assert s['settings']['lift'] == [3, 6] and s['settings']['kcal'] == 2200 and s['settings']['remindAt'] == '21:00'
    t = text(pg); assert 'Rest day' in t and 'swim' not in t.lower() and '0 of 2 sessions' in t, t
    assert week(pg) == ['Mon: rest', 'Tue: rest', 'Wed: plan', 'Thu: rest', 'Fri: rest', 'Sat: plan', 'Sun: cplan'], week(pg)

    # Wednesday, then its backup, then the day both have passed
    t = text(open_('2027-01-06', state(), 'wednesday')); assert "Tonight's session" in t and 'Badminton' not in t and '20-minute' in t
    pg = open_('2027-01-07', state()); assert "Wednesday's session moved here" in text(pg) and week(pg)[2:4] == ['Wed: rest', 'Thu: plan']
    pg = open_('2027-01-07', state(done={'2027-01-06': 12})); assert 'Rest day' in text(pg)
    pg = open_('2027-01-08', state()); assert 'Rest day' in text(pg) and week(pg)[2:4] == ['Wed: miss', 'Thu: rest'], week(pg)
    pg = open_('2027-01-07', state(sick={'2027-01-06': {}})); assert 'moved here' not in text(pg)

    # Saturday asks once; choosing badminton moves lifting to Sunday
    pg = open_('2027-01-09', state(), 'saturday'); t = text(pg); assert 'What are you doing today?' in t and '40-minute' in t and t.count('Badminton') == 1
    pg.click('[data-f=type][data-v=badminton]'); pg.click('[data-act=csave]'); t = text(pg)
    assert 'Lifting moves to Sunday' in t and 'Start' not in t and week(pg)[6] == 'Sun: plan', t
    if SHOTS: pg.screenshot(path=f'{SHOTS}/saturday-badminton.png', full_page=True)
    pg.click('[data-act=cedit]'); assert 'What are you doing today?' in text(pg)
    pg = open_('2027-01-10', state()); assert "Saturday's session moved here" in text(pg)
    pg = open_('2027-01-10', state(done={'2027-01-06': 12, '2027-01-09': 18})); t = text(pg); assert '2 of 2 sessions' in t and 'on track' in t and 'moved' not in t

    # A finished Saturday session is saved, and cardio can still be added
    pg = open_('2027-01-09', state()); pg.click('[data-act=start]'); assert pg.locator('[data-act=set]').count() == 18
    if SHOTS: pg.wait_for_timeout(1000); pg.screenshot(path=f'{SHOTS}/train.png')
    pg.locator('[data-act=set]').first.click(); pg.click('[data-act=finish]'); assert saved(pg)['done'] == {'2027-01-09': 1} and 'Session done' in text(pg)
    pg.click('[data-act=showc]'); assert pg.locator('[data-v=lift]').count() == 0

    # Rep targets: weight goes up until the plates run out, then reps do
    def train(kg, reps):
        pg = open_('2027-01-06', state(ex={**EX, 'squat': {'kg': kg, 'last': [reps, reps]}}))
        pg.click('[data-act=tab][data-t=train]')
        return text(pg), pg.locator('.card.ex .set .reps').first.inner_text()
    t, n = train(8, 12); assert 'Try 9 kg' in t and n == '12'
    t, n = train(9, 12); assert 'add reps' in t and 'Try 10' not in t and n == '13'
    t, n = train(9, 25); assert '3 seconds' in t and n == '25'

    # Calories step up only after 5 hits, and past 2,400 only when weight is flat
    food = lambda n, g: {f'2027-01-{d:02}': {'meals': {}, 'addons': [], 't': g, 'g': g} for d in range(10, 10 + n)}
    assert 'Ready for' not in text(open_('2027-01-18', state(food=food(4, 2200))))
    pg = open_('2027-01-18', state(food=food(8, 2200)), 'raise'); assert 'Ready for 2,300' in text(pg)
    pg.click('[data-act=kcalup]'); t = text(pg); assert 'Ready for' not in t and 'of 2,300' in t
    def heavy(step):
        s = state(food=food(8, 2400), weights=[{'d': f'2027-01-{d:02}', 'kg': 42.3 + d * step} for d in range(4, 18)]); s['settings']['kcal'] = 2400; return text(open_('2027-01-18', s))
    assert 'Ready for 2,500' in heavy(0) and 'Ready for' not in heavy(.06)

    # The day ends at 4am: a late session, food and weight go to the evening before, across month and year ends too
    pg = open_('2027-01-07', state(day='2027-01-06', food={'2027-01-06': {'meals': {'b': ['oats']}, 'addons': []}}), at='02:19')
    assert 'Wed, 6 Jan' in pg.inner_text('.room .eyebrow') or 'WED, 6 JAN' in pg.inner_text('.room .eyebrow')
    assert ask(pg, 'mealNow()') == 'd' and ask(pg, 'total()') > 0
    pg.fill('#wkg', '43'); pg.press('#wkg', 'Enter'); pg.locator('[data-act=addon]').first.click()
    pg.click('[data-act=start]'); assert 'Save this session to' not in text(pg)
    pg.locator('[data-act=set]').first.click(); pg.click('[data-act=finish]'); s = saved(pg)
    assert s['done'] == {'2027-01-06': 1} and s['weights'][-1]['d'] == '2027-01-06' and list(s['food']) == ['2027-01-06'] and s['food']['2027-01-06']['addons'], s
    def tick(t): pg.clock.set_fixed_time(f'2027-01-07T{t}:00+08:00'); ask(pg, 'wake()'); return ask(pg, 'TK')
    assert tick('03:59') == '2027-01-06' and tick('04:00') == '2027-01-07' and ask(pg, 'total()') == 0
    assert ask(open_('2027-01-01', state(), at='00:30'), 'TK') == '2026-12-31'
    # A session still open at 4am gets one more hour, then a clean day opens
    pg = open_('2027-01-07', state(day='2027-01-06'), at='03:50'); pg.click('[data-act=start]'); pg.locator('[data-act=set]').first.click()
    assert tick('04:30') == '2027-01-06' and tick('05:00') == '2027-01-07'
    # Reminders ring on the right night, and one set after midnight belongs to the evening before
    def rings(t, now, day='2027-01-07'):
        s = state(day='2027-01-06'); s['settings']['remindAt'] = t; pg = open_(day, s, at=now)
        return ask(pg, CODE)[0]
    CODE = re.search(r" for\(const id of PIDS\).*", PAGE).group(0)
    CODE = "(()=>{const [H,M]=S.settings.remindAt.split(':').map(Number),out=[];" + CODE + "return out.map(x=>[x.schedule.at.getTime(),x.extra.day])})()"
    ms = lambda t: int(datetime.datetime.fromisoformat(t + ':00+08:00').timestamp() * 1000)
    assert rings('20:30', '02:00') == [ms('2027-01-07T20:30'), '2027-01-07']
    assert rings('00:30', '00:10') == [ms('2027-01-07T00:30'), '2027-01-06']

    # Settings
    pg = open_('2027-01-06', state()); pg.click('[data-act=settings]'); pg.click('[data-act=maxup]'); assert saved(pg)['settings']['maxKg'] == 10
    if SHOTS: pg.wait_for_timeout(600); pg.screenshot(path=f'{SHOTS}/settings.png')
    open_('2027-01-06', None)
    b.close()
assert not errors, errors
print('All plan checks passed')
