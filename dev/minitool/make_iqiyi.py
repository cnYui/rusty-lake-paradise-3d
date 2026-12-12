r"""爱奇艺互动小应用 H5 包 = `build.py --ark` 的产物 + 提示按钮开关（window.__RLP_IQIYI）+ 爱奇艺 JSSDK。

先调 build.py --ark 打出原生横屏与安全区基础包，再在输出目录里：
  1. ark_cfg.js 末尾加 `window.__RLP_IQIYI = true;`（src/core/leyuan.js、rewardad.js 读它）
  2. index.html 里在 ark_cfg.js 之后加爱奇艺 JSSDK <script async>
  3. 重新打 zip（根目录就是 index.html，总量需 <= 20 MB）

用法：python dev/minitool/make_iqiyi.py [--out <目录>] [--zip <zip 路径>]
"""
import argparse
import datetime
import hashlib
import os
import re
import subprocess
import sys
import tempfile
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SDK_URL = 'https://static-d.iqiyi.com/webplatform/jssdk/iqiyi.js'


def main():
    day = datetime.date.today().strftime('%Y%m%d')
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=os.path.join(HERE, f'dist-ark-iqiyi-{day}'))
    ap.add_argument('--zip', default=os.path.join(ROOT, 'upload', 'iqiyi', f'rusty-lake-iqiyi-ch1-10-{day}.zip'))
    a = ap.parse_args()
    out, final_zip = os.path.abspath(a.out), os.path.abspath(a.zip)

    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run([sys.executable, os.path.join(HERE, 'build.py'), '--ark', '--out', out, '--zip', os.path.join(tmp, 'base.zip')], check=True)

    # 爱奇艺包体上限 20 MB，去掉 --ark 注入的 30 MB 离线模型包，回退内置程序化人物（与小红书包一致）
    for fn in os.listdir(out):
        if (fn.startswith('model_') and fn.endswith('.js')) or (fn.startswith('tex_') and fn.endswith('.jpg')) or fn == 'native_models.json':
            os.remove(os.path.join(out, fn))

    cfg = os.path.join(out, 'ark_cfg.js')
    with open(cfg, encoding='utf-8', newline='') as f:
        s = f.read()
    assert '__RLP_IQIYI' not in s, 'ark_cfg.js 已经有 __RLP_IQIYI'
    with open(cfg, 'w', encoding='utf-8', newline='') as f:
        f.write(s.rstrip('\n') + '\n// 爱奇艺互动小应用：显示提示按钮并走爱奇艺激励广告（见 src/core/leyuan.js、rewardad.js）\nwindow.__RLP_IQIYI = true;\nwindow.__RLP_NOROT = false;\n')

    idx = os.path.join(out, 'index.html')
    with open(idx, encoding='utf-8', newline='') as f:
        h = f.read()
    h = re.sub(r'<script src="\./model_[^"]+\.js"></script>\n?', '', h)
    anchor = '<script src="./ark_cfg.js"></script>'
    assert h.count(anchor) == 1, 'index.html 里找不到 ark_cfg.js 的 script 标签'
    assert SDK_URL not in h
    import shutil
    shutil.copyfile(os.path.join(HERE, 'iq_orient.js'), os.path.join(out, 'iq_orient.js'))
    h = h.replace(anchor, anchor + f'\n<script async src="{SDK_URL}"></script>\n<script src="./iq_orient.js"></script>')
    with open(idx, 'w', encoding='utf-8', newline='') as f:
        f.write(h)

    # 爱奇艺平台规范禁止包内任意文本出现“游戏”或“¥”字样（包括源码注释与 \uXXXX 转义）
    text_exts = ('.js', '.css', '.html', '.json')
    replacements = [
        ('继续游戏', '继续体验'),
        ('新游戏', '重新开始'),
        ('游戏', '作品'),
        (r'\u7EE7\u7EED\u6E38\u620F', r'\u7EE7\u7EED\u4F53\u9A8C'),
        (r'\u65B0\u6E38\u620F', r'\u91CD\u65B0\u5F00\u59CB'),
        (r'\u6E38\u620F', r'\u4F5C\u54C1'),
    ]
    for fn in sorted(os.listdir(out)):
        fp = os.path.join(out, fn)
        if not (os.path.isfile(fp) and fn.endswith(text_exts)):
            continue
        with open(fp, encoding='utf-8', newline='') as f:
            txt = f.read()
        for old, new in replacements:
            txt = re.sub(re.escape(old), lambda _: new, txt, flags=re.IGNORECASE)
        for bad in ('游戏', r'\u6e38\u620f', '¥', r'\u00a5', r'\uffe5'):
            assert not re.search(re.escape(bad), txt, flags=re.IGNORECASE), f'{fn} 仍包含禁用文本: {bad}'
        with open(fp, 'w', encoding='utf-8', newline='') as f:
            f.write(txt)

    os.makedirs(os.path.dirname(final_zip), exist_ok=True)
    if os.path.exists(final_zip):
        os.remove(final_zip)
    names = sorted(n for n in os.listdir(out) if os.path.isfile(os.path.join(out, n)))
    assert 'index.html' in names
    with zipfile.ZipFile(final_zip, 'w', zipfile.ZIP_DEFLATED) as z:
        for n in names:
            z.write(os.path.join(out, n), n)
    size = os.path.getsize(final_zip)
    assert size <= 20 * 1024 * 1024, f'zip 超过 20 MB：{size}'
    with open(final_zip, 'rb') as f:
        sha = hashlib.sha256(f.read()).hexdigest()
    print(f'输出目录 {out}\n文件 {names}\nzip {final_zip}  {size} 字节  SHA256 {sha}')


if __name__ == '__main__':
    main()
