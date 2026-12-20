"""把 src/art/models/*.glb 转成小红书小工具能带的形式（容器禁 fetch / 不许 .glb / 单条 base64 要小）：
  - 几何 + 骨架 → m_<id>.js（每个角色一个）：window.__RLP_MODELS[id] = { meta, armature, bones, ibm, mesh: { n, ni, box, data: [base64 小块…] } } }
    顶点量化：位置 Int16（按包围盒）、法线 Int8、UV Uint16、蒙皮索引 / 权重 Uint8×4、索引 Uint16；每块 ≤ 66000 字节（解码后 < 100 KiB，审计不报“大 Base64”）。
  - 贴图 → tex/<id>.jpg（1024²，包内 JPG，用 <img> 加载，CSP 允许）。
加载端是 dev/minitool/models_embed.js（打包时替换 src/art/models.js）。
用法（build.py 会调用）：pack(dist_dir, src_models_dir, tex_size=1024, quality=80) → 返回统计
"""
import base64, io, json, os, re, struct, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'rusty-lake-hotel-3d', 'dev', 'chars'))
import glbinfo  # noqa: E402
from import_rigged import read_acc  # noqa: E402

CHUNK = 66000   # 每块原始字节数（base64 后约 88 KB 字符）


def sanitize(name):
    """和 three.js PropertyBinding.sanitizeNodeName 一致：空白换成 _，去掉 [ ] . : /（GLTFLoader 载入后骨骼就叫这个名字）。"""
    return re.sub(r'[\[\]\.:/]', '', re.sub(r'\s', '_', name))


def pad4(n):
    return (n + 3) & ~3


def convert(glb_path, meta_path, tex_dir, cid, tex_size, quality):
    j, b = glbinfo.load(glb_path)
    nodes = j['nodes']
    prim = j['meshes'][0]['primitives'][0]
    P = read_acc(j, b, prim['attributes']['POSITION']).astype(np.float64)
    N = read_acc(j, b, prim['attributes']['NORMAL']).astype(np.float64)
    UV = read_acc(j, b, prim['attributes']['TEXCOORD_0']).astype(np.float64)
    JI = read_acc(j, b, prim['attributes']['JOINTS_0']).astype(np.uint8)
    WT = read_acc(j, b, prim['attributes']['WEIGHTS_0']).astype(np.float64)
    IDX = read_acc(j, b, prim['indices']).reshape(-1).astype(np.uint32)
    n, ni = len(P), len(IDX)
    assert n < 65535, f'{cid}: 顶点数 {n} 超过 Uint16 索引'
    assert UV.min() >= -1e-6 and UV.max() <= 1 + 1e-6, f'{cid}: UV 超出 0..1（{UV.min()}, {UV.max()}），Uint16 量化会出错'
    lo, hi = P.min(0), P.max(0)
    size = np.maximum(hi - lo, 1e-9)
    q_pos = np.round((P - lo) / size * 65534 - 32767).astype('<i2')
    q_nrm = np.round(np.clip(N, -1, 1) * 127).astype('i1')
    q_uv = np.round(np.clip(UV, 0, 1) * 65535).astype('<u2')
    wsum = WT.sum(1, keepdims=True)
    wsum[wsum == 0] = 1
    q_wt = np.round(WT / wsum * 255).astype('u1')
    sections = [q_pos.tobytes(), q_nrm.tobytes(), q_uv.tobytes(), JI.tobytes(), q_wt.tobytes(), IDX.astype('<u2').tobytes()]
    blob = b''.join(s + b'\0' * (pad4(len(s)) - len(s)) for s in sections)
    chunks = [base64.b64encode(blob[i:i + CHUNK]).decode('ascii') for i in range(0, len(blob), CHUNK)]

    # 骨架：按 skin.joints 的顺序；父索引在这个列表里（-1 = 父是 Armature 之类的非骨骼节点）
    skin = j['skins'][0]
    joint_nodes = skin['joints']
    pos_of = {nid: i for i, nid in enumerate(joint_nodes)}
    parent = {}
    for i, nd in enumerate(nodes):
        for c in nd.get('children', []):
            parent[c] = i
    bones = []
    for nid in joint_nodes:
        nd = nodes[nid]
        bones.append([sanitize(nd['name']), pos_of.get(parent.get(nid), -1),
                      [round(x, 6) for x in nd.get('translation', [0, 0, 0])],
                      [round(x, 7) for x in nd.get('rotation', [0, 0, 0, 1])],
                      [round(x, 6) for x in nd.get('scale', [1, 1, 1])]])
    ibm = read_acc(j, b, skin['inverseBindMatrices']).astype('<f4')
    assert ibm.shape == (len(bones), 16)
    root_ids = j['scenes'][0]['nodes']
    arm = [nodes[i] for i in root_ids if 'mesh' not in nodes[i] and i not in pos_of][0]
    armature = {'name': sanitize(arm.get('name', 'Armature')), 't': arm.get('translation', [0, 0, 0]), 'q': arm.get('rotation', [0, 0, 0, 1]), 's': arm.get('scale', [1, 1, 1])}
    mesh_node = next(nd for nd in nodes if 'mesh' in nd)
    assert not any(k in mesh_node for k in ('translation', 'rotation', 'scale', 'matrix')), f'{cid}: 网格节点有变换，转换器没处理'
    assert armature['t'] == [0, 0, 0] and armature['q'] == [0, 0, 0, 1] and armature['s'] == [1, 1, 1], f'{cid}: Armature 节点有变换，转换器没处理'

    # 贴图
    mat = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']
    im = j['images'][j['textures'][mat]['source']]
    bv = j['bufferViews'][im['bufferView']]
    img = Image.open(io.BytesIO(b[bv.get('byteOffset', 0): bv.get('byteOffset', 0) + bv['byteLength']])).convert('RGB')
    img = img.resize((tex_size, tex_size), Image.LANCZOS)
    os.makedirs(tex_dir, exist_ok=True)
    tex_path = os.path.join(tex_dir, f'{cid}.jpg')
    img.save(tex_path, 'JPEG', quality=quality, optimize=True)

    meta = json.load(open(meta_path, encoding='utf-8'))
    return {
        'meta': meta, 'armature': armature, 'bones': bones,
        'ibm': base64.b64encode(ibm.tobytes()).decode('ascii'),
        'mesh': {'n': n, 'ni': ni, 'box': [float(x) for x in lo] + [float(x) for x in size], 'data': chunks},
    }, {'verts': n, 'tris': ni // 3, 'blob_kb': len(blob) // 1024, 'tex_kb': os.path.getsize(tex_path) // 1024, 'chunks': len(chunks)}


def pack(dist, models_dir, ids, tex_size=1024, quality=80):
    data, stats = {}, {}
    for cid in ids:
        d, s = convert(os.path.join(models_dir, f'{cid}.glb'), os.path.join(models_dir, f'{cid}.json'), os.path.join(dist, 'tex'), cid, tex_size, quality)
        data[cid] = d
        stats[cid] = s
    os.makedirs(dist, exist_ok=True)
    # 每个角色一个脚本（单个文本文件别太大，审计会提醒 > 2 MiB 的文件）
    for cid, d in data.items():
        nl = chr(10)
        js = '// 人物模型 %s（几何 + 骨架，量化后分块 base64）。dev/minitool/pack_models.py 生成，dev/minitool/models_embed.js 读取。' % cid + nl
        js += '(window.__RLP_MODELS = window.__RLP_MODELS || {})[%s] = ' % json.dumps(cid) + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';' + nl
        with open(os.path.join(dist, 'm_%s.js' % cid), 'w', encoding='utf-8', newline=nl) as f:
            f.write(js)
    return stats


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'dev', 'minitool', '_models_test')
    ids = ['crow', 'toad', 'boar', 'pheasant', 'deer', 'rabbit', 'pigeon', 'bellboy']
    st = pack(out, os.path.join(root, 'src', 'art', 'models'), ids)
    tot = 0
    for k, v in st.items():
        print(k, v)
        tot += v['blob_kb'] + v['tex_kb']
    print('几何 + 贴图合计 ≈', tot, 'KB')
