"""检查锈湖三部曲（旅馆 / 天堂岛 / 根源）共享目录 packages/ 的 Git 同步状态。"""
from __future__ import annotations

import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
REPOS = [
    ('hotel', ROOT / 'rusty-lake-hotel-3d', 'src/shared'),
    ('paradise', ROOT / 'rusty-lake-paradise-3d', 'src/shared'),
    ('roots', ROOT / 'rusty-lake-roots-3d', 'shared'),
]


def main() -> int:
    trees = {}
    dirty = {}
    for name, repo, rel in REPOS:
        tree = subprocess.check_output(['git', 'rev-parse', f'HEAD:{rel}'], cwd=repo, text=True).strip()
        st = subprocess.check_output(['git', 'status', '-s', rel], cwd=repo, text=True).strip()
        trees[name] = tree
        dirty[name] = st
        mark = 'DIRTY' if st else 'CLEAN'
        print(f'{name:10s} {rel:12s} HEAD_TREE={tree[:12]} [{mark}]')
        if st:
            for line in st.splitlines():
                print(f'           {line}')
    unique_trees = set(trees.values())
    if len(unique_trees) > 1:
        print(f'WARN: 三仓 HEAD 共享树不一致 ({len(unique_trees)} 个版本): {trees}')
        return 1
    if any(dirty.values()):
        print('WARN: 存在未提交的共享目录改动，请同步到三仓后提交。')
        return 1
    print('PASS: 锈湖三部曲共享目录 packages/ 在三仓完全一致且干净。')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
