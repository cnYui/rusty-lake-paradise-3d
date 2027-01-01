"""锈湖三部曲统一三端打包器（支持 Hotel 与 Paradise 的 小红书 xhs / 233乐园 ark / 爱奇艺 iqiyi 构建与合规闸门）。"""
import argparse, glob, hashlib, json, os, pathlib, re, shutil, subprocess, sys, tempfile, zipfile

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
sys.path.insert(0, str(HERE))
import css_compat  # noqa: E402

SDK_233 = 'https://cdn.233xyx.com/h5ad/metah5ad_v1.min.js'
SDK_IQIYI = 'https://static-d.iqiyi.com/webplatform/jssdk/iqiyi.js'
HOTEL_MODELS = ['crow', 'toad', 'boar', 'pheasant', 'deer', 'rabbit', 'pigeon', 'bellboy', 'owl']
STAGE_MIN = [
    "  width: min(100vw, var(--vh) * 177.7778);\n",
    "  height: min(56.25vw, var(--vh) * 100);\n",
    "  font-size: calc(min(100vw, var(--vh) * 177.7778) / 80);\n",
]

INDEX_TPL = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
<meta name="color-scheme" content="dark">
<title>{title}</title>
<link rel="stylesheet" href="./style.css">
</head>
<body>
<div id="rot"><div id="stage"><canvas id="game"></canvas><div id="ui"></div><div id="boot">载入中……</div></div></div>
<script src="./compat.js"></script>
{pre_rotate}<script src="./rotate.js"></script>
<script src="./audio_out.js"></script>
{pre_game}<script src="./game.js"></script>
</body>
</html>
"""

def find_esbuild():
    cands = [os.environ.get('ESBUILD', ''), str(ROOT / 'rusty-lake-roots-3d/node_modules/@esbuild/win32-x64/esbuild.exe')]
    cands += sorted(glob.glob(r'D:\CodeWorkSpace\*\node_modules\@esbuild\win32-x64\esbuild.exe'))
    for c in cands:
        if c and os.path.exists(c):
            return c
    raise RuntimeError('找不到 esbuild.exe')

def sanitize_iqiyi_dir(dist: pathlib.Path):
    repls = [('继续游戏', '继续体验'), ('新游戏', '重新开始'), ('游戏', '作品'),
             (r'\u7EE7\u7EED\u6E38\u620F', r'\u7EE7\u7EED\u4F53\u9A8C'),
             (r'\u65B0\u6E38\u620F', r'\u91CD\u65B0\u5F00\u59CB'),
             (r'\u6E38\u620F', r'\u4F5C\u54C1')]
    for fp in dist.rglob('*'):
        if fp.is_file() and fp.suffix in {'.js', '.css', '.html', '.json'}:
            txt = fp.read_text('utf-8')
            for a, b in repls:
                txt = re.sub(re.escape(a), lambda _: b, txt, flags=re.I)
            fp.write_text(txt, encoding='utf-8', newline='\n')

def build(game: str, channel: str, out_dir: str = None, zip_path: str = None, no_minify: bool = False):
    assert game in ('hotel', 'paradise') and channel in ('xhs', '233', 'iqiyi')
    gdir = HERE.parents[2] if (HERE.parent.name == 'shared' and HERE.parent.parent.name == 'src') else (ROOT / ('rusty-lake-hotel-3d' if game == 'hotel' else 'rusty-lake-paradise-3d'))
    dist = pathlib.Path(out_dir).resolve() if out_dir else (gdir / 'dev/minitool' / f'dist-{channel}')
    default_zip = gdir / 'upload' / ('xhs-minitool' if channel == 'xhs' else ('ark' if channel == '233' else 'iqiyi')) / f'rusty-lake-{game}-{channel}.zip'
    zpath = pathlib.Path(zip_path).resolve() if zip_path else default_zip
    work = pathlib.Path(tempfile.gettempdir()) / f'rlp_build_{game}_{channel}'
    for d in (work, dist):
        if d.exists(): shutil.rmtree(d)
    dist.mkdir(parents=True, exist_ok=True)
    # Copy src (following src/shared junction!) excluding binary models & release tools
    shutil.copytree(gdir / 'src', work / 'src', symlinks=False, ignore=shutil.ignore_patterns('models', 'release', '_work_*', '*.mp3', '*.ogg', '*.wav'))

    if game == 'hotel':
        shutil.copyfile(HERE / 'models_embed.js', work / 'src/art/models.js')
        if channel == 'xhs':
            mtxt = (work / 'src/art/models.js').read_text('utf-8')
            mtxt = mtxt.replace("async function loadOne(id) {\n",
                                "async function loadOne(id) {\n  if (window.__XHS?.loadModelScript) await window.__XHS.loadModelScript(id);\n")
            (work / 'src/art/models.js').write_text(mtxt, encoding='utf-8')
            # XHS unlocks dinners 2..5 directly from fresh save
            idx_js = (work / 'src/chapters/index.js').read_text('utf-8')
            idx_js = re.sub(r"requires:\s*(?:'[^']+'|\[[^\]]+\]),\s*", "", idx_js)
            (work / 'src/chapters/index.js').write_text(idx_js, encoding='utf-8')

    if channel == 'xhs':
        for fp in (work / 'src').rglob('*.js'):
            s = fp.read_text('utf-8')
            t = s.replace('血', 'x').replace('死', 'S')
            if t != s: fp.write_text(t, encoding='utf-8')

    vendor = (gdir / 'vendor/three').as_posix()
    cmd = [find_esbuild(), 'src/main.js', '--bundle', '--format=iife', '--target=es2017', '--legal-comments=none',
           '--log-level=warning', f'--alias:three={vendor}/three.module.js', f'--alias:three/addons={vendor}/addons',
           f'--outfile={dist / "game.js"}'] + (['--keep-names'] if no_minify else ['--minify'])
    r = subprocess.run(cmd, cwd=str(work), capture_output=True, text=True, encoding='utf-8')
    if r.returncode != 0:
        raise RuntimeError(f'esbuild failed:\n{r.stdout}\n{r.stderr}')
    shutil.rmtree(work)

    for base_js in ('compat.js', 'rotate.js', 'audio_out.js'):
        shutil.copyfile(HERE / base_js, dist / base_js)

    pre_rotate, pre_game = 'window.__RLP_MINITOOL = true;\n', ''
    cfg_lines = ['window.__RLP_MINITOOL = true;']
    if channel == 'xhs':
        reward = os.environ.get('RLP_XHS_REWARD', '1') != '0'
        shutil.copyfile(HERE / 'storage_xhs.js', dist / 'storage_xhs.js')
        shutil.copyfile(HERE / 'xhs_haptics.js', dist / 'xhs_haptics.js')
        pre_rotate = '<script src="./cfg.js"></script>\n<script src="./storage_xhs.js"></script>\n'
        pre_game = '<script src="./xhs_haptics.js"></script>\n'
        if game == 'hotel':
            import pack_models
            pack_models.pack(str(dist), str(gdir / 'src/art/models'), HOTEL_MODELS, quality=80)
            shutil.copyfile(HERE / 'lazy_models.js', dist / 'lazy_models.js')
            pre_game += '<script src="./lazy_models.js"></script>\n'
        if reward:
            shutil.copyfile(HERE / 'xhs_reward.js', dist / 'xhs_reward.js')
            pre_game += '<script src="./xhs_reward.js"></script>\n'
    elif channel == '233':
        cfg_lines += ['window.__RLP_NOROT = true;', 'window.__RLP_233 = true;']
        pre_rotate = f'<script src="./cfg.js"></script>\n<script async src="{SDK_233}"></script>\n'
        if game == 'hotel':
            import pack_models
            pack_models.pack(str(dist), str(gdir / 'src/art/models'), HOTEL_MODELS, quality=70)
            pre_game = ''.join(f'<script src="./m_{m}.js"></script>\n' for m in HOTEL_MODELS)
        else:
            from pack_rlpm import pack_models as pack_rlpm_models
            pre_game = pack_rlpm_models(str(gdir), str(dist))
    elif channel == 'iqiyi':
        cfg_lines += ['window.__RLP_IQIYI = true;', 'window.__RLP_NOROT = false;']
        shutil.copyfile(HERE / 'iq_orient.js', dist / 'iq_orient.js')
        pre_rotate = f'<script src="./cfg.js"></script>\n<script async src="{SDK_IQIYI}"></script>\n<script src="./iq_orient.js"></script>\n'
        if game == 'hotel':
            import pack_models
            pack_models.pack(str(dist), str(gdir / 'src/art/models'), HOTEL_MODELS, quality=70)
            pre_game = ''.join(f'<script src="./m_{m}.js"></script>\n' for m in HOTEL_MODELS)

    (dist / 'cfg.js').write_text('\n'.join(cfg_lines) + '\n', encoding='utf-8', newline='\n')
    title = ('锈湖 旅馆' if channel == 'xhs' else '锈湖旅馆3D') if game == 'hotel' else ('锈湖 天堂岛' if channel == 'xhs' else '锈湖天堂岛3D')
    (dist / 'index.html').write_text(INDEX_TPL.format(title=title, pre_rotate=pre_rotate, pre_game=pre_game), encoding='utf-8', newline='\n')

    # CSS transform & Chrome 61 compatibility check
    css = (gdir / 'styles.css').read_text('utf-8')
    for line in STAGE_MIN: css = css.replace(line, '')
    if (gdir / 'styles_hotel.css').exists():
        hcss = (gdir / 'styles_hotel.css').read_text('utf-8').replace('max(44px, 1.6em)', '44px').replace('max(44px, 3.6em)', '44px')
        css += '\n' + hcss
    mcss = (HERE / 'minitool.css').read_text('utf-8')
    if channel in ('233', 'iqiyi'):
        mcss = mcss.replace('.rotate-hint { display: none !important; }', '') + '\n' + (HERE / 'ark.css').read_text('utf-8')
    css, _ = css_compat.transform(css + '\n' + mcss)
    assert not [f for f in css_compat.scan(css) if f[0] == '布局'], 'CSS Chrome 61 布局兼容检查未通过'
    (dist / 'style.css').write_text(css, encoding='utf-8', newline='\n')

    if channel == 'iqiyi':
        sanitize_iqiyi_dir(dist)

    r_es = subprocess.run([shutil.which('node'), str(HERE / 'es2017_check.js'), str(dist)], capture_output=True, text=True, encoding='utf-8')
    assert r_es.returncode == 0, f'es2017_check failed:\n{r_es.stdout}\n{r_es.stderr}'

    zpath.parent.mkdir(parents=True, exist_ok=True)
    files = sorted(((p.relative_to(dist).as_posix(), p) for p in dist.rglob('*') if p.is_file()), key=lambda t: (t[0] != 'index.html', t[0]))
    with zipfile.ZipFile(zpath, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for arc, full in files: zf.write(full, arc)
    sz = zpath.stat().st_size
    if channel == 'xhs': assert sz < 10_000_000 and len(files) <= 200, f'XHS zip 超限: {sz} bytes, {len(files)} files'
    if channel == 'iqiyi': assert sz <= 20 * 1024 * 1024, f'iQIYI zip 超限: {sz} bytes'
    raw_zip = zpath.read_bytes()
    sha = hashlib.sha256(raw_zip).hexdigest()
    md5 = hashlib.md5(raw_zip).hexdigest()
    try:
        head = subprocess.check_output(['git', 'rev-parse', 'HEAD'], cwd=gdir, text=True).strip()
        dirty = bool(subprocess.check_output(['git', 'status', '--porcelain'], cwd=gdir, text=True).strip())
    except Exception:
        head, dirty = 'unknown', True
    manifest = {
        'game': game,
        'channel': channel,
        'head': head,
        'dirty': dirty,
        'filename': zpath.name,
        'bytes': sz,
        'sha256': sha,
        'md5': md5,
        'entries': len(files),
        'files': {arc: hashlib.sha256(full.read_bytes()).hexdigest() for arc, full in files},
    }
    pathlib.Path(str(zpath) + '.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'[{game}:{channel}] OK -> {zpath.name} ({len(files)} files, {sz/1024/1024:.2f} MB, sha256={sha[:16]}...)')

if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--game', required=True, choices=['hotel', 'paradise'])
    ap.add_argument('--channel', default='xhs', choices=['xhs', '233', 'iqiyi', 'all'])
    ap.add_argument('--ark', action='store_true')
    ap.add_argument('--release', action='store_true')
    ap.add_argument('--no-minify', action='store_true')
    ap.add_argument('--out')
    ap.add_argument('--zip')
    args = ap.parse_args()
    channels = ['xhs', '233', 'iqiyi'] if args.channel == 'all' else ['233' if args.ark else args.channel]
    for ch in channels:
        build(args.game, ch, None if args.channel == 'all' else args.out, None if args.channel == 'all' else args.zip, args.no_minify)
