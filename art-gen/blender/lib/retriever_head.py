"""리트리버 동료 머리 · 귀 · 꼬리 (2026-12-01, 사용자 "동료 리트리버 리소스 다운로드 수정").

원본: Sketchfab 'Dog Cartoon' — Miguexx24(@josmiguelsp2406), CC BY 4.0, 태그 golden-retriever · 1,853면 로우 폴리.
  받은 파일(저장소 밖): art-gen/out/sketchfab/dog-cartoon-retriever.glb
  https://sketchfab.com/3d-models/dog-cartoon-2140e86988ea47d9b2958eef50de4e81
원본은 재질이 회색 하나뿐이고 부위가 메시로 나뉘어 있다 — 머리 polySurface14 · 늘어진 귀 pCube5 · 코 pSphere2 · 눈 pSphere3 · 꼬리 pCube4.
몸 · 다리(polySurface12 · 15 · 18)는 버리고 KayKit 몸을 쓴다. 앞은 −y(비버 머리 · KayKit 몸과 같은 쪽).
원본 그대로는 리트리버로 안 읽혔다(첫 시험: 마름모 눈 · 귀가 머리에 묻힘 · 주둥이 없음 → "코코넛") — 그래서
  털 = 리트리버 털색(동료 털 밝기 → 크림 · 금 · 붉은 금 · 초콜릿, 판타지 색 동료는 그대로) · 귀 = 한 톤 짙게 · 바깥으로 벌림,
  눈 = 주인공 비버와 같은 큰 흰자 눈, 주둥이 = 크림 덩이 + 혀. 모자 · 투구는 개 머리 꼭대기로 옮긴다.
kaykit_allies.beaverize 가 ALLY_HEAD=retriever 일 때 비버 머리 · 노 꼬리 대신 이것을 쓴다.
"""
import os
import math
import colorsys
import bpy
from mathutils import Vector, Matrix

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
GLB = os.path.join(ROOT, 'art-gen', 'out', 'sketchfab', 'dog-cartoon-retriever.glb')
ROLE = {'polySurface14': 'head', 'pCube5': 'ears', 'pSphere2': 'nose', 'pSphere3': 'eyes', 'pCube4': 'tail'}
HEAD_W = float(os.environ.get('RET_HEAD_W', '1.12'))   # 머리 메시 폭 = KayKit 사람 머리 폭 × 이 값(귀는 따로 더 넓다)
HEAD_DZ = float(os.environ.get('RET_HEAD_DZ', '0.06'))  # 머리 가운데를 사람 머리 가운데보다 (머리 폭 × 이 값) 위로
TAIL_K = float(os.environ.get('RET_TAIL_K', '0.5'))     # 꼬리 크기 = 머리 배율 × 이 값
EAR_OUT = float(os.environ.get('RET_EAR_OUT', '22'))    # 귀 벌림(도) — 귀 끝이 머리 밖으로
EYE_K = float(os.environ.get('RET_EYE_K', '0.9'))       # 눈 크기(주인공 비버 눈 비율 대비)
# 리트리버 털 — 동료 털 밝기 순(어두운 → 밝은)
COATS = ['#6e3f24', '#9c5a2c', '#c27b34', '#d99a46', '#e8b763', '#f2d39c']


def _hex(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def _to_hex(rgb):
    return '#%02x%02x%02x' % tuple(max(0, min(255, int(round(c * 255)))) for c in rgb)


def _shade(hexcol, k):
    return _to_hex([c * k for c in _hex(hexcol)])


def _mix(a, b, t):
    return _to_hex([x * (1 - t) + y * t for x, y in zip(_hex(a), _hex(b))])


def coat(fur):
    """동료 털색 → 리트리버 털색. 판타지 색(보라 · 파랑 · 초록 · 분홍 …)은 그대로 — 동료를 가르는 색이라"""
    r, g, b = _hex(fur)
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    hd = h * 360
    if s > 0.22 and not (12 <= hd <= 52):
        return fur
    if s < 0.12 and v > 0.85:   # 흰 털 동료 → 크림 흰색
        return '#f6e8cc'
    if s < 0.12 and v < 0.35:   # 검은 털 → 검은 래브라도
        return '#2c2622'
    lum = 0.3 * r + 0.59 * g + 0.11 * b
    i = min(len(COATS) - 1, max(0, int((lum - 0.08) / 0.62 * len(COATS))))   # 비버 갈색 대부분이 금빛 쪽으로
    return COATS[i]


def tone_for(tone):
    """비버 털 · 밝은 · 짙은 색 → 리트리버 세 톤"""
    f = coat(tone.get('fur', '#9a6640'))
    return {'fur': f, 'light': _mix(f, '#fff4dc', 0.62), 'dark': _shade(f, 0.72)}


def _bake(o):
    """부모 · 변환을 메시에 굽는다(월드 = 메시 좌표)"""
    mw = o.matrix_world.copy()
    o.parent = None
    o.data = o.data.copy()
    o.data.transform(mw)
    o.matrix_world = Matrix()


def _bounds(objs):
    ws = [o.matrix_world @ v.co for o in objs for v in o.data.vertices]
    lo = Vector((min(w.x for w in ws), min(w.y for w in ws), min(w.z for w in ws)))
    hi = Vector((max(w.x for w in ws), max(w.y for w in ws), max(w.z for w in ws)))
    return lo, hi


def build(M, coll, tone, C):
    """→ dict(role → [obj]) 원본 크기 그대로(월드 = 메시 좌표). M = 비버 재질(_mats(tone_for(…)))"""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=GLB)
    new = [o for o in bpy.data.objects if o not in before]
    parts = {}
    for o in new:
        key = o.name.split('_aiToon')[0].split('_phong')[0]
        if o.type == 'MESH' and key in ROLE:
            parts.setdefault(ROLE[key], []).append(o)
    keep = {o.name for v in parts.values() for o in v}
    for o in [o for v in parts.values() for o in v]:
        _bake(o)
        if o.name not in coll.objects:
            coll.objects.link(o)
    for o in new:
        if o.name not in keep:
            bpy.data.objects.remove(o, do_unlink=True)
    hlo, hhi = _bounds(parts['head'])
    hc = (hlo + hhi) / 2
    D = (hhi.x - hlo.x) / 0.74   # 개 머리 폭 / 비버 머리 폭 — 비버 눈 크기 · 외곽선을 개 단위로
    # 귀 — 위 안쪽 끝을 축으로 바깥으로 벌린다
    for o in parts.get('ears', []):
        for v in o.data.vertices:
            sx = 1 if v.co.x > 0 else -1
            piv = Vector((sx * 0.55, v.co.y, 1.95))
            d = v.co - piv
            a = math.radians(EAR_OUT) * sx
            v.co = piv + Vector((d.x * math.cos(a) - d.z * math.sin(a), d.y, d.x * math.sin(a) + d.z * math.cos(a)))
    # 눈 — 원본 마름모 눈 자리에 주인공 비버와 같은 흰자 · 눈동자 · 반사광
    eyes = parts.pop('eyes', [])
    eye_c = []
    for o in eyes:
        for sx in (-1, 1):
            vs = [v.co for v in o.data.vertices if v.co.x * sx > 0]
            if vs:
                eye_c.append((sx, sum(vs, Vector()) / len(vs), max(v.y for v in vs)))
        bpy.data.objects.remove(o, do_unlink=True)
    out_eyes = []
    k = EYE_K * D
    for sx, c, _ in eye_c:
        n = (c - hc).normalized().lerp(Vector((0, -1, 0)), 0.5).normalized()
        rot = C.look_rot(n)
        p = c + n * 0.02
        out_eyes.append(C.mesh_obj(f'ret_eye{sx}', C.ellipsoid(p, (0.085 * k, 0.095 * k, 0.05 * k), seg=20, rings=12, rot=rot), M['sclera'], coll))
        pc = p + n * 0.058 * k + Vector((-sx * 0.016 * k, 0, -0.01 * k))   # 흰자 겉면(0.05k) 밖으로 — 비버 값(0.036)이면 개 머리 곡면에서 흰자 속에 묻혔다
        out_eyes.append(C.mesh_obj(f'ret_pupil{sx}', C.ellipsoid(pc, (0.056 * k, 0.064 * k, 0.01 * k), seg=16, rings=10, rot=rot), M['pupil'], coll))
        out_eyes.append(C.mesh_obj(f'ret_eyehi{sx}', C.ellipsoid(pc + n * 0.012 * k + Vector((-0.014 * k, 0, 0.022 * k)), (0.016 * k, 0.016 * k, 0.004 * k), seg=10, rings=6, rot=rot), M['white'], coll))
    parts['eyes'] = out_eyes
    # 주둥이 — 코 뒤 아래 크림 덩이 · 혀
    nlo, nhi = _bounds(parts['nose'])
    nc = (nlo + nhi) / 2
    parts['face'] = [
        C.mesh_obj('ret_muzzle', C.ellipsoid(nc + Vector((0, 0.06, -0.11)), (0.27, 0.17, 0.15), seg=10, rings=7), M['light'], coll, smooth=False),
        C.mesh_obj('ret_tongue', C.ellipsoid(nc + Vector((0, -0.02, -0.27)), (0.07, 0.045, 0.08), seg=10, rings=7), M['blush'], coll, smooth=False),
    ]
    ear = C.principled(f"ret_ear_{tone['dark']}", tone['dark'], rough=0.92, coat=0.0)
    mats = {'head': M['fur'], 'ears': ear, 'nose': M['nose'], 'tail': M['fur']}
    for role, objs in parts.items():
        if role not in mats:
            continue
        for o in objs:
            o.data.materials.clear()
            o.data.materials.append(mats[role])
            for p in o.data.polygons:
                p.use_smooth = False   # 로우 폴리 면 그대로(KayKit · 주인공 로우 폴리 결)
    return parts


def place(parts, hc, w, hip_back, hip_z, hats=(), btop=None, helmets=(), htop=None):
    """머리 묶음을 사람 머리 자리(hc · 폭 w)에, 꼬리를 엉덩이 뒤에. 모자(비버 머리 꼭대기 btop 기준) · KayKit 투구(사람 머리 꼭대기 htop 기준)를
    개 머리 꼭대기로 옮기고 개 머리 폭만큼 키운다"""
    head_objs = parts.get('head', [])
    lo, hi = _bounds(head_objs)
    s = w * HEAD_W / (hi.x - lo.x)
    c0 = (lo + hi) / 2
    T = Matrix.Translation(hc + Vector((0, 0, HEAD_DZ * w))) @ Matrix.Scale(s, 4) @ Matrix.Translation(-c0)
    for role in ('head', 'ears', 'nose', 'eyes', 'face'):
        for o in parts.get(role, []):
            o.matrix_world = T @ o.matrix_world
    tail = parts.get('tail', [])
    if tail:
        tlo, thi = _bounds(tail)
        base = Vector(((tlo.x + thi.x) / 2, tlo.y, tlo.z + 0.25 * (thi.z - tlo.z)))   # 꼬리 뿌리 = 몸 쪽(앞 끝) 아래쪽
        st = s * TAIL_K
        Tt = Matrix.Translation(Vector((0, hip_back, hip_z))) @ Matrix.Scale(st, 4) @ Matrix.Translation(-base)
        for o in tail:
            o.matrix_world = Tt @ o.matrix_world
    lo2, hi2 = _bounds(head_objs)
    top = Vector(((lo2.x + hi2.x) / 2, (lo2.y + hi2.y) / 2, hi2.z))
    k = HEAD_W * 1.05
    if btop is not None:
        Th = Matrix.Translation(top + Vector((0, 0, -0.02 * w))) @ Matrix.Scale(k, 4) @ Matrix.Translation(-btop)
        for o in hats:
            o.matrix_world = Th @ o.matrix_world
    if htop is not None:   # 뼈에 묶인(스키닝) KayKit 투구 — 오브젝트 행렬은 두고 메시 꼭짓점을 옮긴다(쉬는 자세)
        Th = Matrix.Translation(top + Vector((0, 0, 0.02 * w))) @ Matrix.Scale(k, 4) @ Matrix.Translation(-htop)
        for o in helmets:
            mw = o.matrix_world
            o.data = o.data.copy()
            o.data.transform(mw.inverted() @ Th @ mw)
    return s
