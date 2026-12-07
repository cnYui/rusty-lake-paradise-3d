r"""在构建包和容器 CSP 中验证小红书振动 / 赞赏（模拟原生桥，不代表实体设备或真实支付）。

用法：python dev/minitool/test_xhs_haptics_reward.py <包目录> [--no-reward-dist 目录] [--ark-dist 目录]
未提供两个对照目录时顺序构建，避免 build.py 共享 _work 的并发写入。
覆盖首页 / 重载 / 手动入口、真实热点与自动通关、倒计时取消、版本 / 方法 / 异常 / 超时和两个构建隔离边界。
"""
import argparse
import functools
import http.server
import json
import os
from pathlib import Path
import socketserver
import subprocess
import sys
import threading
import time

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CSP = ("default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "font-src 'self'; media-src 'self'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'")
results = []


def check(name, ok, detail=None):
    results.append(bool(ok))
    print(('PASS ' if ok else 'FAIL ') + name + ('  ' + json.dumps(detail, ensure_ascii=False) if detail is not None and not ok else ''), flush=True)


def poll(page, expression, timeout=30):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        if page.evaluate('!!(' + expression + ')'):
            return True
        page.wait_for_timeout(100)
    return False


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Content-Security-Policy', CSP)
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

    def log_message(self, *args):
        pass

    def do_GET(self):
        # 用包里的同一份外链脚本快速测版本边界，无内联脚本 / eval / 外部资源。
        if self.path == '/capabilities.html':
            scripts = ['xhs_haptics.js'] + (['xhs_reward.js'] if Path(self.directory, 'xhs_reward.js').exists() else [])
            html = '<!doctype html><html><body>' + ''.join('<script src="./' + name + '"></script>' for name in scripts) + '</body></html>'
            data = html.encode('utf-8')
            self.send_response(200)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        else:
            super().do_GET()


def serve(directory):
    server = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(directory)))
    server.daemon_threads = True
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, 'http://127.0.0.1:' + str(server.server_address[1])


MOCK = r"""
(function () {
  var cfg = %s;
  var calls = window.__nativeCalls = [];
  var data = {};
  window.__unhandled = [];
  window.__csp = [];
  window.addEventListener('unhandledrejection', function (event) { window.__unhandled.push(String(event.reason)); });
  document.addEventListener('securitypolicyviolation', function (event) { window.__csp.push(event.violatedDirective); });
  function record(name, value) {
    calls.push({ name: name, value: value, time: Date.now() });
    if (cfg.throwApi) throw new Error('模拟原生同步异常');
    if (cfg.rejectApi) return Promise.reject(new Error('模拟原生拒绝'));
    if (cfg.hangApi) return new Promise(function () {});
    return Promise.resolve({ errMsg: name + ':ok' });
  }
  var options = { miniToolEnv: { buildVersion: cfg.version } };
  var mt = {
    getLaunchOptions: function () {
      if (cfg.launchThrow) throw new Error('启动参数失败');
      if (cfg.launchHang) return new Promise(function () {});
      return Promise.resolve({ miniToolEnv: { buildVersion: cfg.asyncVersion == null ? cfg.version : cfg.asyncVersion } });
    },
    vibrateShort: function (value) { return record('short', value); },
    vibrateLong: function () { return record('long'); },
    rewardAuthor: function () { return record('reward'); },
    setCloseRetentionEnabled: function (value) { return record('retention', value); },
    getStorageInfo: function () { return Promise.resolve({ keys: Object.keys(data) }); },
    getStorage: function (o) { return Promise.resolve({ data: data[o.key] || null }); },
    setStorage: function (o) { data[o.key] = o.data; return Promise.resolve({}); },
    removeStorage: function (o) { delete data[o.key]; return Promise.resolve({}); }
  };
  (cfg.missing || []).forEach(function (name) { delete mt[name]; });
  if (!cfg.noXhs) window.xhs = { launchOptions: cfg.asyncOnly ? null : options, miniTool: mt };
  if (cfg.storageDenied) {
    Object.defineProperty(window, 'sessionStorage', { get: function () { throw new Error('会话存储禁用'); } });
  }
})();
"""


def open_page(browser, base, config=None, game=False, ua=None):
    context = browser.new_context(viewport={'width': 960, 'height': 540}, user_agent=ua)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.add_init_script(MOCK % json.dumps(config if config is not None else {'version': 9540001}))
    page.goto(base + ('/index.html' if game else '/capabilities.html'))
    if game:
        assert poll(page, 'window.RLP && RLP.ready', 120), '构建包启动超时'
        assert page.evaluate('RLP.bootError') is None, page.evaluate('RLP.bootError')
        assert poll(page, "document.querySelector('.menu.show .menu-play')", 15), '标题菜单未显示'
    else:
        page.evaluate('window.__XHS.client.ready')
    return context, page, errors


def calls(page, name=None):
    return page.evaluate('(name) => window.__nativeCalls.filter(x => !name || x.name === name)', name)


def no_errors(page, errors, label):
    check(label + '：无页面异常、未处理拒绝或 CSP 违规', not errors and page.evaluate('!__unhandled.length && !__csp.length'), errors)


def probe(page):
    page.evaluate("""() => {
      __XHS.haptic.short('light'); __XHS.haptic.long();
      if (__XHS.reward) {
        __XHS.reward.start();
        var links = document.createElement('div'); document.body.appendChild(links);
        __XHS.reward.menu(links); __XHS.reward.invoke();
      }
    }""")
    page.wait_for_timeout(150)


def build_comparison(name, extra, reward='1'):
    directory = HERE / ('dist-v2-test-' + name)
    env = dict(os.environ, RLP_XHS_REWARD=reward)
    log = HERE / ('_test_out_v2_build_' + name + '.log')
    with log.open('w', encoding='utf-8') as output:
        subprocess.run([sys.executable, '-X', 'utf8', str(HERE / 'build.py'), '--release', '--out', str(directory),
                        '--zip', str(ROOT / 'upload/xhs-minitool' / ('test-v2-' + name + '.zip'))] + extra,
                       check=True, env=env, stdout=output, stderr=subprocess.STDOUT)
    return directory


def main():
    parser = argparse.ArgumentParser(description='小红书振动与赞赏构建验收')
    parser.add_argument('dist', type=Path)
    parser.add_argument('--no-reward-dist', type=Path)
    parser.add_argument('--ark-dist', type=Path)
    args = parser.parse_args()
    disabled = args.no_reward_dist or build_comparison('reward-off', [], '0')
    ark = args.ark_dist or build_comparison('ark', ['--ark'])
    for directory, expected in [(args.dist, True), (disabled, False), (ark, False)]:
        index = (directory / 'index.html').read_text(encoding='utf-8')
        game = (directory / 'game.js').read_text(encoding='utf-8')
        check(str(directory.name) + '：赞赏模块与入口开关一致', ('xhs_reward.js' in index) == expected and (directory / 'xhs_reward.js').exists() == expected
              and ('__XHS.reward' in game) == expected)
    ark_game = (ark / 'game.js').read_text(encoding='utf-8')
    check('233 包没有新模块、新钩子或赞赏文案', '__XHS' not in ark_game and '请作者吃颗糖' not in ark_game
          and not (ark / 'xhs_haptics.js').exists() and not (ark / 'xhs_reward.js').exists())
    check('云存储模块保持逐字节一致', (args.dist / 'storage_xhs.js').read_bytes() == (HERE / 'storage_xhs.js').read_bytes())
    servers = [serve(directory.resolve()) for directory in [args.dist, disabled]]
    base, off_base = servers[0][1], servers[1][1]
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            context, page, errors = open_page(browser, base, game=True)
            check('9540001 首页恰好一次赞赏', len(calls(page, 'reward')) == 1)
            check('启动开启挽留，enabled 必须是布尔 true', len(calls(page, 'retention')) == 1 and calls(page, 'retention')[0]['value'].get('enabled') is True)
            check('首页入口复用 menu-link，和成就 / 设置并排', page.locator('.menu-links .menu-link.xhs-reward-btn').count() == 1)
            page.wait_for_timeout(850)
            page.locator('.menu-links .xhs-reward-btn').click()
            check('菜单赞赏真实鼠标可点', len(calls(page, 'reward')) == 2, calls(page, 'reward'))
            page.wait_for_timeout(850)
            before_double = len(calls(page, 'reward'))
            # 两次 Playwright 调用在繁忙机器上可能相隔超过 800 ms；在同一浏览器任务内发两次 click 才是真正连点。
            page.evaluate("var b = document.querySelector('.menu-links .xhs-reward-btn'); b.click(); b.click();")
            check('菜单赞赏同一任务内连点只调用一次', len(calls(page, 'reward')) == before_double + 1, calls(page, 'reward'))
            captures = HERE / '_test_out_v2_20261207_capabilities'
            captures.mkdir(exist_ok=True)
            page.screenshot(path=str(captures / 'title-reward.png'))
            page.reload()
            assert poll(page, 'window.RLP && RLP.ready && !RLP.bootError', 120)
            check('页面内重载不重复自动赞赏', len(calls(page, 'reward')) == 0)
            page.evaluate("RLP.timeScale = 60; RLP.start(1, { skipIntro: true })")
            page.evaluate('RLP.idle()')
            page.wait_for_timeout(700)  # CSS 入场动画不跟随游戏加速
            page.evaluate('__nativeCalls.length = 0')
            point = page.evaluate("""() => {
              var s = RLP.ctx.hotspots.get('overview_gate');
              var p = new RLP.ctx.THREE.Box3().setFromObject(s.object).getCenter(new RLP.ctx.THREE.Vector3());
              var v = RLP.ctx.views.project(p.toArray()), r = document.getElementById('game').getBoundingClientRect();
              return { x: r.left + v.x * r.width, y: r.top + v.y * r.height };
            }""")
            page.mouse.click(point['x'], point['y'])
            assert poll(page, "RLP.state.view === 'beach_mid'")
            check('真实鼠标点中热点触发 light', any(x.get('value') == {'type': 'light'} for x in calls(page, 'short')))
            page.wait_for_timeout(200)
            page.evaluate('__nativeCalls.length = 0')
            page.mouse.move(700, 270)
            page.mouse.down()
            page.mouse.move(850, 320, steps=10)
            page.mouse.up()
            page.wait_for_timeout(150)
            check('拖动视角不触发振动', len(calls(page, 'short')) == 0)
            page.evaluate('RLP.ctx.engine.renderEnabled = false')
            outcome = page.evaluate("(async () => { RLP.timeScale = 60; return await RLP.autoplay({ stepDelay: 0 }); })()")
            check('第一灾完整自动通关', outcome['ok'] and outcome['steps'] == outcome['total'], outcome)
            check('拿道具 / 解题 / 成就有 medium，通关有 long', any(x.get('value') == {'type': 'medium'} for x in calls(page, 'short')) and len(calls(page, 'long')) >= 1)
            page.evaluate("""() => {
              RLP.ctx.ui.hideEnding(); RLP.ctx.ui.autoAdvance = true; RLP.timeScale = 1;
              RLP.ctx.ui.setEndingNext(() => ({number: 2, label: {zh: '第二灾'}, title: {zh: '蛙灾'}}));
              window.__advanced = 0; RLP.ctx.ui.on('next', () => { __advanced++; });
              RLP.ctx.ui.ending({zh: '验收'});
            }""")
            assert poll(page, "document.querySelector('.ending-row .xhs-reward-btn')")
            page.wait_for_timeout(3700)
            before = len(calls(page, 'reward'))
            page.locator('.ending-row .xhs-reward-btn').click()
            page.evaluate('RLP.timeScale = 60')
            page.wait_for_timeout(500)
            check('结尾赞赏可点且取消自动进入下一灾', len(calls(page, 'reward')) == before + 1 and page.evaluate('__advanced === 0 && !!document.querySelector(".ending.show")'))
            no_errors(page, errors, '完整包')
            context.close()

            cases = [
                ('低版本9490001', {'version': 9490001}),
                ('版本未知', {}),
                ('非法版本', {'version': '9540oops'}),
                ('所有接口缺失', {'version': 9540001, 'missing': ['vibrateShort', 'vibrateLong', 'rewardAuthor', 'setCloseRetentionEnabled']}),
                ('无SDK', {'noXhs': True}),
                ('异步版本抛错', {'launchThrow': True}),
                ('异步版本挂起', {'launchHang': True}),
            ]
            for name, config in cases:
                # 三个关键降级场景也走无参数完整首页，防止仅在隔离脚本里通过而游戏启动失败。
                full_game = name in ['低版本9490001', '版本未知', '所有接口缺失']
                context, page, errors = open_page(browser, base, config, game=full_game)
                probe(page)
                check(name + '：原生接口零调用且不显示赞赏', not calls(page) and page.locator('.xhs-reward-btn').count() == 0)
                no_errors(page, errors, name)
                context.close()

            for missing, expected in [(['rewardAuthor'], ['short', 'long']),
                                      (['setCloseRetentionEnabled'], ['short', 'long', 'reward']),
                                      (['vibrateShort'], ['long', 'reward', 'retention']),
                                      (['vibrateLong'], ['short', 'reward', 'retention'])]:
                context, page, errors = open_page(browser, base, {'version': 9540001, 'missing': missing})
                probe(page)
                check('单个方法缺失仅关闭对应能力：' + missing[0], sorted(set(x['name'] for x in calls(page))) == sorted(expected))
                no_errors(page, errors, missing[0])
                context.close()

            for version, haptic, reward in [(9499999, False, False), (9500001, True, False), (9532999, True, False), (9533001, True, True), ('9540001', True, True)]:
                context, page, errors = open_page(browser, base, {'version': version})
                probe(page)
                check(str(version) + '：忽略末三位后分别执行版本门槛', bool(calls(page, 'short')) == haptic and bool(calls(page, 'reward')) == reward
                      and bool(calls(page, 'retention')) == reward)
                context.close()

            for name, config in [('异步版本', {'asyncOnly': True, 'asyncVersion': 9540001}),
                                 ('同步异常', {'version': 9540001, 'throwApi': True}),
                                 ('异步拒绝', {'version': 9540001, 'rejectApi': True}),
                                 ('原生挂起', {'version': 9540001, 'hangApi': True}),
                                 ('会话存储禁用', {'version': 9540001, 'storageDenied': True})]:
                context, page, errors = open_page(browser, base, config)
                probe(page)
                check(name + '：能力可调用', bool(calls(page, 'short')) and bool(calls(page, 'reward')))
                if config.get('hangApi'):
                    page.wait_for_timeout(5100)
                    page.evaluate('__XHS.reward.invoke()')
                    check('赞赏超时释放防连点锁且不阻塞页面', len(calls(page, 'reward')) == 2)
                elif config.get('storageDenied'):
                    page.wait_for_timeout(850)
                    page.evaluate("__XHS.reward.menu(document.querySelector('div'))")
                    page.wait_for_timeout(100)
                    check('sessionStorage 失败使用内存防重复', len(calls(page, 'reward')) == 1)
                no_errors(page, errors, name)
                context.close()

            context, page, errors = open_page(browser, base)
            page.evaluate("__XHS.haptic.short('light'); for(var i=0;i<30;i++){__XHS.haptic.short('heavy');__XHS.haptic.short('medium');}")
            page.wait_for_timeout(220)
            shorts = calls(page, 'short')
            check('全局短振限频并保留较强反馈', len(shorts) == 2 and shorts[-1]['value'] == {'type': 'heavy'} and shorts[1]['time'] - shorts[0]['time'] >= 80, shorts)
            page.evaluate("__XHS.haptic.long(); __XHS.haptic.long(); __XHS.haptic.short('invalid')")
            page.wait_for_timeout(1050)
            page.evaluate('__XHS.haptic.long()')
            longs = calls(page, 'long')
            check('长振至少间隔一秒，非法短振强度不调用', len(longs) == 2 and longs[1]['time'] - longs[0]['time'] >= 1000 and len(calls(page, 'short')) == 2)
            no_errors(page, errors, '限频')
            context.close()

            # iOS / Android 的 JSAPI 门槛相同；UA 模拟只验证集成路径，不代表真实马达或付款。
            for name, ua in [('iOS', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_4 like Mac OS X)'), ('Android', 'Mozilla/5.0 (Linux; Android 8.1.0) Chrome/61.0.3163.98 Mobile')]:
                context, page, errors = open_page(browser, base, ua=ua)
                probe(page)
                check(name + ' UA：桥调用兼容', bool(calls(page, 'short')) and bool(calls(page, 'reward')))
                no_errors(page, errors, name)
                context.close()
            context, page, errors = open_page(browser, off_base, game=True)
            check('RLP_XHS_REWARD=0：运行时没有整个赞赏对象或按钮', page.evaluate('!__XHS.reward') and page.locator('.xhs-reward-btn').count() == 0
                  and not calls(page, 'reward') and not calls(page, 'retention'))
            no_errors(page, errors, '关闭赞赏包')
            context.close()
            browser.close()
    finally:
        for server, _ in servers:
            server.shutdown()
            server.server_close()
    passed = sum(results)
    print(f'通过 {passed}/{len(results)}', flush=True)
    return 0 if passed == len(results) else 1


if __name__ == '__main__':
    sys.exit(main())
