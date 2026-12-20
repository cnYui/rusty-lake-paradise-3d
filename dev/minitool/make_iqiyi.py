import pathlib, subprocess, sys
REL = next(p for p in [pathlib.Path(__file__).resolve().parents[2] / 'src/shared/release/build_channel.py', pathlib.Path(__file__).resolve().parents[3] / 'packages/release/build_channel.py'] if p.exists())
raise SystemExit(subprocess.call([sys.executable, str(REL), '--game', 'paradise', '--channel', 'iqiyi', *sys.argv[1:]]))
