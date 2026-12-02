"""동료 머리 · 귀 · 꼬리 — 리트리버 바탕 + 견종 · 동물 갈래 (2026-12-01).

1판(사용자 "동료 리트리버 리소스 다운로드 수정"): 동료 전원 리트리버.
2판(사용자 "동료를 조금더 다양하게 추가" → 견종 나누기 · 다른 동물 섞기): 같은 개 머리 메시를 바탕으로
  귀(늘어진 · 긴 · 선 · 둥근) · 주둥이 길이 · 꼬리(말린 · 깃털 · 몽당 · 고양이 · 고리 무늬 · 사자) · 무늬(얼굴 가면 · 점 · 눈 둘레 · 줄무늬 · 갈기)를
  갈래(SPECIES)마다 바꿔 견종 6(리트리버 · 시바 · 허스키 · 코기 · 비글 · 달마시안) · 동물 7(고양이 · 여우 · 곰 · 판다 · 너구리 · 사자 · 호랑이)로 나눈다.
  새 모델을 받지 않는다 — 한 메시에서 갈라야 그림결(로우 폴리 · 셀 칠 · 흰자 눈)이 동료끼리 같다(11-25 동물 교체는 모델마다 결이 달라 되돌렸다).
  동료 → 갈래는 KIND 표(동료 id 고정, 해시 아님). ALLY_KIND=retriever 면 1판 그대로(되돌리기).
  털색: 판타지 색 동료(보라 · 파랑 · 초록 …)는 그 색 그대로 — 갈래는 모양 · 무늬만 바꾼다. 갈색 계열은 갈래 털색 × 동료 밝기.

원본: Sketchfab 'Dog Cartoon' — Miguexx24(@josmiguelsp2406), CC BY 4.0, 태그 golden-retriever · 1,853면 로우 폴리.
  받은 파일(저장소 밖): art-gen/out/sketchfab/dog-cartoon-retriever.glb
  https://sketchfab.com/3d-models/dog-cartoon-2140e86988ea47d9b2958eef50de4e81
원본은 재질이 회색 하나뿐이고 부위가 메시로 나뉘어 있다 — 머리 polySurface14 · 늘어진 귀 pCube5 · 코 pSphere2 · 눈 pSphere3 · 꼬리 pCube4.
몸 · 다리(polySurface12 · 15 · 18)는 버리고 KayKit 몸을 쓴다. 앞은 −y(비버 머리 · KayKit 몸과 같은 쪽). 원본 좌표: 머리 가운데 ≈ (0, −0.04, 1.69) · 반지름 ≈ 0.75.
원본 그대로는 리트리버로 안 읽혔다(첫 시험: 마름모 눈 · 귀가 머리에 묻힘 · 주둥이 없음 → "코코넛") — 그래서
  눈 = 주인공 비버와 같은 큰 흰자 눈, 주둥이 = 밝은 덩이(+ 개는 혀), 늘어진 귀 = 한 톤 짙게 · 바깥으로 벌림. 모자 · 투구는 머리 꼭대기로 옮긴다.
kaykit_allies.beaverize 가 ALLY_HEAD=retriever 일 때 비버 머리 · 노 꼬리 대신 이것을 쓴다.
"""
import os
import math
import colorsys
import bpy
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..'))
GLB = os.path.join(ROOT, 'art-gen', 'out', 'sketchfab', 'dog-cartoon-retriever.glb')
ROLE = {'polySurface14': 'head', 'pCube5': 'ears', 'pSphere2': 'nose', 'pSphere3': 'eyes', 'pCube4': 'tail'}
HEAD_W = float(os.environ.get('RET_HEAD_W', '1.12'))   # 머리 메시 폭 = KayKit 사람 머리 폭 × 이 값(귀는 따로 더 넓다)
HEAD_DZ = float(os.environ.get('RET_HEAD_DZ', '0.06'))  # 머리 가운데를 사람 머리 가운데보다 (머리 폭 × 이 값) 위로
TAIL_K = float(os.environ.get('RET_TAIL_K', '0.5'))     # 꼬리 크기 = 머리 배율 × 이 값
EAR_OUT = float(os.environ.get('RET_EAR_OUT', '22'))    # 귀 벌림(도) — 귀 끝이 머리 밖으로
EYE_K = float(os.environ.get('RET_EYE_K', '0.9'))       # 눈 크기(주인공 비버 눈 비율 대비)
# 3판 다듬기(12-01, 사용자: "동료가 다양해지긴 했는데 퀄이좀 아쉬워" → "지금 머리 다듬기") — 원본 1,853면 평면 칠 + 셀 단계가 얼룩진 각면으로 보였고,
# 선 귀(육각뿔) · 사자 갈기(타원 덩이) · 낮은 분할 둥근 귀가 각졌다. 머리 · 귀 · 코 · 꼬리를 한 단 나눠 매끈하게(셀 띠가 깨끗한 곡선),
# 선 귀는 끝이 뾰족한 잎 꼴, 갈기는 끝이 가는 털 뭉치 두 톤으로. RET_POLISH=0 이면 2판 그대로
POLISH = os.environ.get('RET_POLISH', '1') == '1'


def _subdiv(o, level=1):
    """나누기 한 단을 메시에 굽고 매끈하게 — 원본 좌표(월드 = 메시) 그대로"""
    if not POLISH:
        return
    m = o.modifiers.new('ret_sub', 'SUBSURF')
    m.levels = m.render_levels = level
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    o.modifiers.remove(m)
    old = o.data
    o.data = me
    for p in o.data.polygons:
        p.use_smooth = True
    if old.users == 0:
        bpy.data.meshes.remove(old)


def _smooth(o):
    if POLISH:
        for p in o.data.polygons:
            p.use_smooth = True
    return o
# 리트리버 털 — 동료 털 밝기 순(어두운 → 밝은)
COATS = ['#6e3f24', '#9c5a2c', '#c27b34', '#d99a46', '#e8b763', '#f2d39c']
CAT_COATS = ['#3b3532', '#6f7279', '#a9acb2', '#c8742e', '#e3a258', '#f1e4cf']   # 검은 · 회색 · 은회 · 생강 · 귤 · 크림
HC = Vector((0, -0.04, 1.69))   # 원본 머리 가운데
SNOUT_Y = -0.5                  # 주둥이 줄이기 — 이보다 앞(−y)인 머리 아래쪽 꼭짓점만. 갈래 모두 0.56~0.8: 원본 길이면 3/4 시점에서 먼 쪽 주둥이 윤곽선이
#   볼을 가로지르는 검은 금으로 보였다(2판 근접 확인 — 고양이 0.5 만 깨끗). 주둥이 덩이 · 코가 개 얼굴을 맡는다

# 갈래 — ears: drop(원본 늘어진) · long(비글 긴 귀) · prick(선 귀, ear=(밑 반지름, 높이, 벌림°)) · round(둥근 귀)
#   tail: orig(원본) · curl · plume · fox · stub · cat · lion · ringed
#   coat: (털, 밝은 털) — 판타지 색 동료는 무시. region: 머리 면 칠하기(cheeks · mask · blaze) · snout: 주둥이 길이 배율
SPECIES = {
    'retriever': dict(ears='drop', tail='orig', snout=0.7),
    'shiba': dict(ears='prick', ear=(0.25, 0.56, 16), tail='curl', coat=('#dc9a56', '#fff6e6'), region='cheeks', snout=0.66),
    'husky': dict(ears='prick', ear=(0.25, 0.62, 10), tail='plume', coat=('#6b7381', '#f6f5f0'), region='mask', brows=True, snout=0.7),
    'corgi': dict(ears='prick', ear=(0.3, 0.74, 24), tail='stub', coat=('#e0883c', '#fff3e2'), region='blaze', snout=0.66),
    'beagle': dict(ears='long', tail='orig', coat=('#b8743a', '#fff6ea'), region='blaze', ear_col='#6a3e22', snout=0.7),
    'dalmatian': dict(ears='drop', tail='orig', coat=('#f4f1ea', '#ffffff'), spots='#2a2522', ear_col='#2a2522', snout=0.7),
    'cat': dict(ears='prick', ear=(0.24, 0.44, 18), tail='cat', snout=0.5, tongue=False, palette=CAT_COATS, inner='pink',
                muzzle=(0.2, 0.12, 0.11), nose_k=0.7, nose_col='#e07c8a'),
    'fox': dict(ears='prick', ear=(0.26, 0.74, 14), ear_tip='#3a2620', tail='fox', snout=0.8, coat=('#e0702a', '#fff4e6'), region='cheeks',
                tongue=False, muzzle=(0.2, 0.17, 0.13), nose_k=0.85),
    'bear': dict(ears='round', tail='stub', snout=0.6, coat=('#7a4a2a', '#dcb88c'), tongue=False, muzzle=(0.3, 0.19, 0.17)),
    'panda': dict(ears='round', ear_col='#2a2623', tail='stub', snout=0.66, coat=('#f4f2ec', '#ffffff'), patches='#2a2623', tongue=False,
                  muzzle=(0.28, 0.18, 0.16), fixed_coat=True),
    'raccoon': dict(ears='prick', ear=(0.23, 0.38, 26), tail='ringed', snout=0.64, coat=('#8c8e94', '#f2f0ea'), bandit='#2c2a28', tongue=False,
                    muzzle=(0.22, 0.16, 0.13), nose_k=0.85),
    'lion': dict(ears='round', tail='lion', snout=0.6, coat=('#e2a548', '#fff0d0'), mane='#a8562a', tongue=False, muzzle=(0.28, 0.18, 0.16)),
    'tiger': dict(ears='round', tail='cat', tail_tip=True, snout=0.56, coat=('#f0962a', '#fff4e6'), stripes='#2a201c', region='cheeks',
                  tongue=False, muzzle=(0.27, 0.17, 0.15)),
}
# 동료 → 갈래 (2026-12-01) — 이름 · 성격 · 옛 무늬(roster_looks)대로. 이웃 대열이 겹치지 않게 등급 · 역할마다 섞었다. 스킨은 바탕 동료를 따른다
KIND = {
    # 일반
    'toto': 'shiba', 'bobo': 'bear', 'kiki': 'corgi', 'dodo': 'beagle', 'momo': 'panda', 'pipi': 'retriever', 'gugu': 'raccoon',
    'nana': 'dalmatian', 'rara': 'husky', 'sisi': 'fox', 'lulu': 'cat', 'haha': 'retriever',
    # 희귀
    'mia': 'cat', 'leon': 'lion', 'pyro': 'tiger', 'brook': 'beagle', 'flint': 'shiba', 'moss': 'bear', 'reed': 'fox', 'cinder': 'corgi',
    'pebble': 'dalmatian', 'willow': 'retriever', 'gale': 'husky', 'coral': 'cat', 'ash': 'raccoon', 'birch': 'retriever',
    # 영웅
    'sera': 'retriever', 'garen': 'retriever', 'marina': 'dalmatian', 'volt': 'corgi', 'storm': 'husky', 'frost': 'husky', 'blaze': 'tiger',
    'sage': 'panda', 'hawk': 'fox', 'tide': 'beagle', 'anvil': 'bear',
    # 전설
    'ari': 'tiger', 'nox': 'cat', 'bronn': 'bear', 'orion': 'shiba', 'ember': 'fox', 'luna': 'retriever',
    # 신화 · 한정
    'aurora': 'cat', 'titan': 'bear', 'solar': 'lion', 'tempest': 'husky', 'abyss': 'raccoon', 'phoenix': 'fox', 'autumn': 'shiba',
    # 초월
    'celes': 'cat', 'gaia': 'panda', 'inferno': 'tiger', 'leviathan': 'husky',
    # 새 동료(12-01) — 뽑기 셋 · 상점 셋
    'bao': 'panda', 'kong': 'shiba', 'rocky': 'raccoon', 'coco': 'corgi', 'dot': 'dalmatian', 'rex': 'lion',
}


def kind_of(base):
    k = os.environ.get('ALLY_KIND') or KIND.get(base or '', 'retriever')
    return k if k in SPECIES else 'retriever'


def _hex(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]


def _to_hex(rgb):
    return '#%02x%02x%02x' % tuple(max(0, min(255, int(round(c * 255)))) for c in rgb)


def _shade(hexcol, k):
    return _to_hex([c * k for c in _hex(hexcol)])


def _mix(a, b, t):
    return _to_hex([x * (1 - t) + y * t for x, y in zip(_hex(a), _hex(b))])


def _fantasy(fur):
    r, g, b = _hex(fur)
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    return s > 0.22 and not (12 <= h * 360 <= 52)


def _lum(fur):
    r, g, b = _hex(fur)
    return 0.3 * r + 0.59 * g + 0.11 * b


def coat(fur, coats=COATS):
    """동료 털색 → 리트리버(또는 coats) 털색. 판타지 색(보라 · 파랑 · 초록 · 분홍 …)은 그대로 — 동료를 가르는 색이라"""
    r, g, b = _hex(fur)
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    if _fantasy(fur):
        return fur
    if s < 0.12 and v > 0.85:   # 흰 털 동료 → 크림 흰색
        return '#f6e8cc'
    if s < 0.12 and v < 0.35:   # 검은 털 → 검은 래브라도
        return '#2c2622'
    i = min(len(coats) - 1, max(0, int((_lum(fur) - 0.08) / 0.62 * len(coats))))   # 비버 갈색 대부분이 금빛 쪽으로
    return coats[i]


def tone_for(tone, base=None):
    """비버 털 · 밝은 · 짙은 색 → 갈래 세 톤. 판타지 색은 그대로, 갈색 계열은 갈래 털색 × 동료 밝기(같은 갈래끼리 조금씩 다르게)"""
    f0 = tone.get('fur', '#9a6640')
    sp = SPECIES[kind_of(base)]
    if sp.get('coat') and (sp.get('fixed_coat') or not _fantasy(f0)):
        k = 1.0 if sp.get('fixed_coat') else min(1.1, max(0.84, 0.9 + 0.35 * (_lum(f0) - 0.4)))
        f = _shade(sp['coat'][0], k)
        return {'fur': f, 'light': sp['coat'][1], 'dark': _shade(f, 0.72)}
    f = coat(f0, sp.get('palette', COATS))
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


def _mat(C, col):
    return C.principled(f'ret_mark_{col}', col, rough=0.92, coat=0.0)


def _xf(bm, M):
    for v in bm.verts:
        v.co = M @ v.co
    return bm


def _frame(n, up=Vector((0, 0, 1))):
    """표면 법선 n → (가로 접선, 세로 접선, n) 회전 행렬(로컬 x = 가로, y = 세로, z = 법선)"""
    n = Vector(n).normalized()
    t1 = up.cross(n)
    if t1.length < 1e-4:
        t1 = Vector((1, 0, 0))
    t1.normalize()
    t2 = n.cross(t1).normalized()
    return Matrix((t1, t2, n)).transposed()


def _new(C, name, bm, mat, coll, ink=True):
    o = C.mesh_obj(name, bm, mat, coll, smooth=False)
    o['kmat'] = 1   # 만들 때 재질을 정했다 — 아래 재질 고리가 덮지 않는다
    if not ink:   # 얇은 무늬 조각 — 외곽선을 두르면 테두리가 무늬보다 굵다(kaykit_allies 외곽선 고리는 'outline' 이 있으면 건너뛴다)
        m = o.modifiers.new('outline', 'SOLIDIFY')
        m.thickness = 0.0
        m.show_render = m.show_viewport = False
    return o


def _surface(tree, d, c=HC):
    """머리 가운데 c 에서 d 쪽 겉면 점 · 법선(바깥에서 안으로 쏜다)"""
    d = Vector(d).normalized()
    hit = tree.ray_cast(c + d * 3.0, -d)
    if hit[0] is None:
        return c + d * 0.75, d
    n = hit[1] if hit[1].dot(d) > 0 else -hit[1]
    return hit[0], n.normalized()


def _decal(C, name, tree, d, rad, mat, coll, up=Vector((0, 0, 1)), lift=0.004, th=0.03):
    p, n = _surface(tree, d)
    R = _frame(n, up)
    bm = C.ellipsoid((0, 0, 0), (rad[0], rad[1], th), seg=12, rings=6)
    return _new(C, name, _xf(bm, Matrix.Translation(p + n * lift) @ R.to_4x4()), mat, coll, ink=False)


def _prick_ear(C, sx, spec, mats, coll, tip=None):
    """선 귀 — 납작한 육각뿔(밑은 머리 위 옆에 묻힌다) + 안쪽 밝은 뿔 · 여우는 끝을 짙게"""
    r, h, tilt = spec
    a = math.radians(tilt)
    d = Vector((sx * math.sin(a), 0.1, math.cos(a))).normalized()
    base = Vector((sx * 0.4, 0.04, 2.1))
    R = C.look_rot(d).to_matrix().to_4x4()
    flat = Matrix.Diagonal((1.0, 0.55, 1.0, 1.0))
    out = []
    if POLISH:   # 잎 꼴 귀 — 둥근 밑에서 뾰족한 끝으로 좁아진다(육각뿔은 칸 크기에서 각진 삼각 판이었다)
        def leaf(rr, hh, th):
            bm = C.ellipsoid((0, 0, 0), (rr, rr * th, hh / 2), seg=18, rings=12)
            for v in bm.verts:
                t = (v.co.z + hh / 2) / hh
                k = 1.0 - 0.92 * max(0.0, t) ** 1.7
                v.co.x *= k
                v.co.y *= 0.4 + 0.6 * k
            return bm
        out.append(_smooth(_new(C, f'ret_ear{sx}', _xf(leaf(r, h, 0.5), Matrix.Translation(base + d * (h * 0.42)) @ R), mats['ear'], coll)))
        out.append(_smooth(_new(C, f'ret_earin{sx}', _xf(leaf(r * 0.6, h * 0.72, 0.3), Matrix.Translation(base + d * (h * 0.46) + Vector((0, -0.07, 0))) @ R),
                                mats['inner'], coll, ink=False)))
        if tip:
            out.append(_smooth(_new(C, f'ret_eartip{sx}', _xf(leaf(r * 0.5, h * 0.38, 0.55), Matrix.Translation(base + d * (h * 0.74)) @ R), mats['tip'], coll)))
        return out
    bm = C.cone((0, 0, 0), r, 0.0, h, seg=6)
    out.append(_new(C, f'ret_ear{sx}', _xf(bm, Matrix.Translation(base + d * (h / 2)) @ R @ flat), mats['ear'], coll))
    bm = C.cone((0, 0, 0), r * 0.58, 0.0, h * 0.72, seg=6)
    fwd = Vector((0, -0.06, 0))
    out.append(_new(C, f'ret_earin{sx}', _xf(bm, Matrix.Translation(base + d * (h * 0.1 + h * 0.36) + fwd) @ R @ Matrix.Diagonal((1.0, 0.3, 1.0, 1.0))),
                    mats['inner'], coll, ink=False))
    if tip:
        bm = C.cone((0, 0, 0), r * 0.44, 0.0, h * 0.4, seg=6)
        out.append(_new(C, f'ret_eartip{sx}', _xf(bm, Matrix.Translation(base + d * (h * 0.6 + h * 0.2)) @ R @ Matrix.Diagonal((1.06, 0.62, 1.02, 1.0))),
                        mats['tip'], coll))
    return out


def _round_ear(C, sx, mats, coll):
    rot = Matrix.Rotation(math.radians(-sx * 28), 4, 'Y')
    c = Vector((sx * 0.5, 0.08, 2.16))
    sg, rg = (20, 14) if POLISH else (10, 7)
    o1 = _new(C, f'ret_ear{sx}', _xf(C.ellipsoid((0, 0, 0), (0.2, 0.09, 0.18), seg=sg, rings=rg), Matrix.Translation(c) @ rot), mats['ear'], coll)
    o2 = _new(C, f'ret_earin{sx}', _xf(C.ellipsoid((0, 0, 0), (0.11, 0.03, 0.1), seg=sg, rings=rg), Matrix.Translation(c + Vector((0, -0.075, -0.01))) @ rot),
              mats['inner'], coll, ink=False)
    return [_smooth(o1), _smooth(o2)]


def _tail(C, kind, sp, M, mats, coll):
    """새 꼬리 — 뿌리가 원점(+y 뒤 · +z 위). o['root'] 로 place 가 뿌리를 엉덩이에 붙인다"""
    out = []
    fur = M['fur']
    if kind == 'curl':   # 시바 — 등 위로 말린 고리
        out.append(_new(C, 'ret_tail', C.tube([(0, 0, 0), (0, 0.04, 0.2), (0, 0.1, 0.38)], [0.09, 0.1, 0.1], seg=8), fur, coll))
        ring = C.torus((0, 0, 0), 0.2, 0.1, seg=14, ring=6)   # 고리 면을 몸 길이 쪽(y-z 면)으로 세운다
        out.append(_new(C, 'ret_tail2', _xf(ring, Matrix.Translation((0, 0.18, 0.6)) @ Matrix.Rotation(math.radians(90), 4, 'Y')), fur, coll))
    elif kind == 'plume':   # 허스키 — 등 위로 휜 깃털 꼬리 · 끝 흰 털
        out.append(_new(C, 'ret_tail', C.tube([(0, 0, 0), (0, 0.14, 0.28), (0, 0.18, 0.58), (0, 0.04, 0.82)], [0.08, 0.17, 0.17, 0.07], seg=8), fur, coll))
        out.append(_new(C, 'ret_tailtip', C.ellipsoid((0, 0.05, 0.8), (0.1, 0.1, 0.12), seg=8, rings=6), mats['light'], coll))
    elif kind == 'fox':   # 여우 — 굵고 긴 꼬리 · 흰 끝
        out.append(_new(C, 'ret_tail', C.tube([(0, 0, 0), (0, 0.3, 0.12), (0, 0.55, 0.38), (0, 0.64, 0.7)], [0.07, 0.2, 0.22, 0.13], seg=8), fur, coll))
        out.append(_new(C, 'ret_tailtip', C.ellipsoid((0, 0.65, 0.78), (0.14, 0.14, 0.17), seg=8, rings=6), mats['light'], coll))
    elif kind == 'stub':   # 코기 · 곰 · 판다 — 몽당
        out.append(_new(C, 'ret_tail', C.ellipsoid((0, 0.08, 0.06), (0.15, 0.14, 0.15), seg=10, rings=7), mats.get('tail', fur), coll))
    elif kind in ('cat', 'lion'):   # 고양이 · 호랑이 — 가늘고 S 자로 선 꼬리 · 사자는 끝 술
        pts = [(0, 0, 0), (0, 0.3, 0.06), (0, 0.5, 0.34), (0, 0.46, 0.72), (0, 0.34, 0.9)]
        out.append(_new(C, 'ret_tail', C.tube(pts, [0.06, 0.06, 0.058, 0.055, 0.05], seg=8), fur, coll))
        if kind == 'lion':
            out.append(_new(C, 'ret_tailtip', C.ellipsoid((0, 0.32, 0.95), (0.11, 0.11, 0.13), seg=8, rings=6), mats['mane'], coll))
        elif sp.get('tail_tip'):
            out.append(_new(C, 'ret_tailtip', C.ellipsoid((0, 0.34, 0.9), (0.065, 0.065, 0.09), seg=8, rings=6), mats['stripe'], coll))
    elif kind == 'ringed':   # 너구리 — 굵은 꼬리에 짙은 고리
        pts = [Vector((0, 0.02, 0.0)), Vector((0, 0.2, 0.08)), Vector((0, 0.38, 0.22)), Vector((0, 0.5, 0.42)), Vector((0, 0.55, 0.64)), Vector((0, 0.52, 0.84))]
        for i, p in enumerate(pts):
            r = 0.1 + 0.06 * math.sin(math.pi * (i + 0.5) / len(pts))
            out.append(_new(C, f'ret_tail{i}', C.ellipsoid(p, (r, r, r * 0.9), seg=8, rings=6), mats['band'] if i % 2 else fur, coll))
    for o in out:
        o['root'] = (0.0, 0.0, 0.0)
        _smooth(o)
    return out


def build(M, coll, tone, C, base=None):
    """→ dict(role → [obj]) 원본 크기 그대로(월드 = 메시 좌표). M = 비버 재질(_mats(tone_for(…))) · base = 동료 id(갈래 고르기)"""
    kind = kind_of(base)
    sp = SPECIES[kind]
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
    import bmesh
    for o in [o for r in ('head', 'ears', 'nose', 'tail') for o in parts.get(r, [])]:   # 원본 UV 이음매에서 갈라진 꼭짓점을 붙인다 — 안 붙이면 외곽선 껍질이 이음매에서 벌어져 얼굴에 검은 금이 갔다(2판 근접 확인)
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.004)
        bm.to_mesh(o.data)
        bm.free()
    dark = sp.get('ear_col') or tone['dark']
    mats = {
        'ear': _mat(C, dark), 'light': M['light'], 'mane': _mat(C, sp.get('mane', tone['dark'])),
        'inner': M['inner'] if sp.get('inner') == 'pink' else M['light'], 'tip': _mat(C, sp.get('ear_tip', tone['dark'])),
        'stripe': _mat(C, sp.get('stripes', tone['dark'])), 'band': _mat(C, sp.get('bandit', tone['dark'])),
    }
    if kind == 'panda':
        mats['tail'] = mats['ear']
    # 주둥이 길이 — 앞 아래 꼭짓점만 SNOUT_Y 쪽으로(위로 갈수록 덜 — 이마 선이 끊기지 않게)
    f = sp.get('snout', 1.0)
    if f != 1.0:
        for o in parts['head']:
            for v in o.data.vertices:
                if v.co.y < SNOUT_Y:
                    w = min(1.0, max(0.0, (1.88 - v.co.z) / 0.16))
                    v.co.y = v.co.y + (SNOUT_Y + (v.co.y - SNOUT_Y) * f - v.co.y) * w
        for o in parts['nose']:
            lo, hi = _bounds([o])
            c = (lo + hi) / 2
            c2 = Vector((c.x, SNOUT_Y + (c.y - SNOUT_Y) * f, c.z))
            o.data.transform(Matrix.Translation(c2) @ Matrix.Scale(sp.get('nose_k', 1.0), 4) @ Matrix.Translation(-c))
    elif sp.get('nose_k'):
        for o in parts['nose']:
            lo, hi = _bounds([o])
            c = (lo + hi) / 2
            o.data.transform(Matrix.Translation(c) @ Matrix.Scale(sp['nose_k'], 4) @ Matrix.Translation(-c))
    for role in ('head', 'ears', 'nose', 'tail'):   # 3판 — 한 단 나눠 매끈하게(무늬 · 눈 자리를 재는 BVH 도 나눈 머리로)
        for o in parts.get(role, []):
            _subdiv(o)
    hlo, hhi = _bounds(parts['head'])
    hc = (hlo + hhi) / 2
    D = (hhi.x - hlo.x) / 0.74   # 개 머리 폭 / 비버 머리 폭 — 비버 눈 크기 · 외곽선을 개 단위로
    hm = parts['head'][0].data   # 머리는 메시 하나
    tree = BVHTree.FromPolygons([v.co.copy() for v in hm.vertices], [list(p.vertices) for p in hm.polygons])
    # 귀
    ek = sp['ears']
    if ek in ('drop', 'long'):   # 원본 늘어진 귀 — 위 안쪽 끝을 축으로 바깥으로 벌린다 · 비글은 길게
        out_deg = EAR_OUT if ek == 'drop' else EAR_OUT * 0.5
        for o in parts.get('ears', []):
            for v in o.data.vertices:
                sx = 1 if v.co.x > 0 else -1
                piv = Vector((sx * 0.55, v.co.y, 1.95))
                d = v.co - piv
                if ek == 'long':
                    d = Vector((d.x * 0.85, d.y, d.z * 1.45))
                a = math.radians(out_deg) * sx
                v.co = piv + Vector((d.x * math.cos(a) - d.z * math.sin(a), d.y, d.x * math.sin(a) + d.z * math.cos(a)))
            o['kmat'] = 1
            o.data.materials.clear()
            o.data.materials.append(mats['ear'])
    else:
        for o in parts.pop('ears', []):
            bpy.data.objects.remove(o, do_unlink=True)
        parts['ears'] = []
        for sx in (-1, 1):
            if ek == 'prick':
                parts['ears'] += _prick_ear(C, sx, sp['ear'], dict(mats, ear=_mat(C, sp.get('ear_col', tone['fur']))), coll, tip=sp.get('ear_tip'))
            else:
                parts['ears'] += _round_ear(C, sx, mats, coll)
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
    marks = []
    k = EYE_K * D
    for sx, c, _ in eye_c:
        n = (c - hc).normalized().lerp(Vector((0, -1, 0)), 0.5).normalized()
        rot = C.look_rot(n)
        p = c + n * 0.02
        out_eyes.append(C.mesh_obj(f'ret_eye{sx}', C.ellipsoid(p, (0.085 * k, 0.095 * k, 0.05 * k), seg=20, rings=12, rot=rot), M['sclera'], coll))
        pc = p + n * 0.058 * k + Vector((-sx * 0.016 * k, 0, -0.01 * k))   # 흰자 겉면(0.05k) 밖으로 — 비버 값(0.036)이면 개 머리 곡면에서 흰자 속에 묻혔다
        out_eyes.append(C.mesh_obj(f'ret_pupil{sx}', C.ellipsoid(pc, (0.056 * k, 0.064 * k, 0.01 * k), seg=16, rings=10, rot=rot), M['pupil'], coll))
        out_eyes.append(C.mesh_obj(f'ret_eyehi{sx}', C.ellipsoid(pc + n * 0.012 * k + Vector((-0.014 * k, 0, 0.022 * k)), (0.016 * k, 0.016 * k, 0.004 * k), seg=10, rings=6, rot=rot), M['white'], coll))
        dd = (c - HC)
        if sp.get('patches'):   # 판다 — 눈 둘레 처진 검은 털(흰자 뒤)
            dp = (dd + Vector((sx * 0.06, 0, -0.06))).normalized()
            marks.append(_decal(C, f'ret_patch{sx}', tree, dp, (0.16 * k, 0.2 * k), _mat(C, sp['patches']), coll, up=Vector((-sx * 0.35, 0, 1)), th=0.03 * k))
        if sp.get('bandit'):   # 너구리 — 눈을 가로지르는 짙은 띠
            dp = (dd + Vector((sx * 0.08, 0, -0.02))).normalized()
            marks.append(_decal(C, f'ret_band{sx}', tree, dp, (0.23 * k, 0.13 * k), mats['band'], coll, th=0.03 * k))
        if sp.get('brows'):   # 허스키 — 눈 위 흰 점
            dp = (dd + Vector((sx * 0.04, 0, 0.2))).normalized()
            marks.append(_decal(C, f'ret_brow{sx}', tree, dp, (0.06 * k, 0.045 * k), M['light'], coll, th=0.02 * k))
    parts['eyes'] = out_eyes
    # 주둥이 — 코 뒤 아래 밝은 덩이 · 개는 혀
    nlo, nhi = _bounds(parts['nose'])
    nc = (nlo + nhi) / 2
    mz = sp.get('muzzle', (0.27, 0.17, 0.15))
    parts['face'] = [_smooth(_new(C, 'ret_muzzle', C.ellipsoid(nc + Vector((0, 0.06, -0.11)), mz, seg=18 if POLISH else 10, rings=12 if POLISH else 7), M['light'], coll, ink=False))]   # 외곽선 없이 — 머리에 묻힌 쪽 껍질이 얼굴을 가로지르는 검은 금으로 보였다
    if sp.get('tongue', True):
        parts['face'].append(C.mesh_obj('ret_tongue', C.ellipsoid(nc + Vector((0, -0.02, -0.27)), (0.07, 0.045, 0.08), seg=10, rings=7), M['blush'], coll, smooth=False))
    # 무늬
    if sp.get('spots'):   # 달마시안 — 검은 점(고정 자리 · 크기)
        sm = _mat(C, sp['spots'])
        for i, (d, r) in enumerate([((0.42, -0.45, 0.62), 0.11), ((-0.5, -0.2, 0.72), 0.09), ((0.72, 0.1, 0.28), 0.1), ((-0.7, 0.32, 0.38), 0.12),
                                    ((0.2, 0.42, 0.86), 0.1), ((-0.25, 0.7, 0.35), 0.09), ((0.6, -0.55, -0.05), 0.07), ((-0.12, -0.3, 0.95), 0.07)]):
            marks.append(_decal(C, f'ret_spot{i}', tree, d, (r, r * 0.85), sm, coll))
    if sp.get('stripes'):   # 호랑이 — 이마 세 줄(세로) · 볼 두 줄(가로)
        for i, x in enumerate((-0.22, 0.0, 0.22)):
            marks.append(_decal(C, f'ret_str{i}', tree, (x, -0.42, 0.85), (0.035, 0.15 if x == 0 else 0.11), mats['stripe'], coll))
        for sx in (-1, 1):   # 볼 세 줄 — 모자가 이마를 덮어도 호랑이로 읽히게 굵고 길게(첫 시험: 이마 줄이 모자에 가려 시바와 같아 보였다)
            for j, z in enumerate((0.22, 0.02, -0.18)):
                marks.append(_decal(C, f'ret_cheek{sx}{j}', tree, (sx * 0.85, -0.32, z), (0.21, 0.045), mats['stripe'], coll))
            marks.append(_decal(C, f'ret_side{sx}', tree, (sx * 0.8, 0.35, 0.35), (0.05, 0.18), mats['stripe'], coll))
    if sp.get('mane') and POLISH:   # 사자 3판 — 얼굴 둘레 끝이 가는 털 뭉치 두 겹 · 두 톤(덩이 열넷은 칸 크기에서 울퉁불퉁한 고리였다)
        mdk = _mat(C, _shade(sp['mane'], 0.78))
        for layer, (n, rad, ln, ycen) in enumerate(((16, 0.78, 0.36, 0.26), (12, 0.64, 0.28, 0.12))):
            for i in range(n):
                a = 2 * math.pi * (i + 0.5 * layer) / n
                d = Vector((math.cos(a), 0.18, math.sin(a) * 0.95)).normalized()
                p = HC + Vector((math.cos(a) * rad, ycen, math.sin(a) * rad * 0.94))
                bm = C.ellipsoid((0, 0, 0), (0.2, 0.15, ln / 2), seg=12, rings=8)
                for v in bm.verts:
                    t = (v.co.z + ln / 2) / ln
                    k = 1.0 - 0.45 * max(0.0, t) ** 2.0   # 끝을 덜 좁혀 복슬한 털 뭉치(0.85 는 가시 · 햇살로 읽혔다)
                    v.co.x *= k
                    v.co.y *= k
                R = C.look_rot(d).to_matrix().to_4x4()
                o = _new(C, f'ret_mane{layer}_{i}', _xf(bm, Matrix.Translation(p + d * (ln * 0.3)) @ R), mats['mane'] if (i + layer) % 2 else mdk, coll)
                marks.append(_smooth(o))
    elif sp.get('mane'):   # 사자 — 얼굴 둘레 굵은 갈기 덩이
        for i in range(14):
            a = 2 * math.pi * i / 14
            p = HC + Vector((math.cos(a) * 0.8, 0.22, math.sin(a) * 0.74))
            marks.append(_new(C, f'ret_mane{i}', C.ellipsoid(p, (0.27, 0.22, 0.25), seg=8, rings=6), mats['mane'], coll))
    parts['marks'] = marks
    # 꼬리
    if sp['tail'] != 'orig':
        for o in parts.pop('tail', []):
            bpy.data.objects.remove(o, do_unlink=True)
        parts['tail'] = _tail(C, sp['tail'], sp, M, mats, coll)
    # 재질 — 원본 조각(만들 때 정하지 않은 것)만
    for o in parts['nose']:   # 코는 짙은 색이라 외곽선이 필요 없다 — 코 껍질이 주둥이 윤곽선을 겹쳐 그렸다
        m_ = o.modifiers.new('outline', 'SOLIDIFY')
        m_.thickness = 0.0
        m_.show_render = m_.show_viewport = False
    mfix = {'head': M['fur'], 'ears': mats['ear'], 'nose': _mat(C, sp['nose_col']) if sp.get('nose_col') else M['nose'], 'tail': M['fur']}
    for role, objs in parts.items():
        if role not in mfix:
            continue
        for o in objs:
            if o.get('kmat'):
                continue
            o.data.materials.clear()
            o.data.materials.append(mfix[role])
            for p in o.data.polygons:
                p.use_smooth = POLISH   # 2판 = 로우 폴리 면 그대로, 3판 = 매끈하게(나눈 머리)
    # 머리 면 칠하기 — 갈래 무늬(볼 · 가면 · 이마 줄). 면 가운데 자리로 고른다(원본 좌표)
    reg = sp.get('region')
    if reg:
        for o in parts['head']:
            o.data.materials.append(M['light'])
            for p in o.data.polygons:
                c = p.center
                if reg == 'cheeks':   # 시바 · 여우 · 호랑이 — 볼 · 턱 밝게
                    on = (c.y < -0.2 and c.z < 1.6) or c.z < 1.4
                elif reg == 'mask':   # 허스키 — 얼굴 아래 반 · 이마 가운데 줄 밝게
                    on = (c.z < 1.66 and c.y < 0.15) or (abs(c.x) < 0.14 and c.y < -0.2 and c.z < 2.2)
                else:   # blaze — 코기 · 비글 · 이마 가운데 흰 줄 · 주둥이
                    on = (abs(c.x) < 0.15 and c.y < -0.1 and c.z < 2.3) or (c.z < 1.5 and c.y < -0.3)
                p.material_index = 1 if on else 0
    return parts


def place(parts, hc, w, hip_back, hip_z, hats=(), btop=None, helmets=(), htop=None):
    """머리 묶음을 사람 머리 자리(hc · 폭 w)에, 꼬리를 엉덩이 뒤에. 모자(비버 머리 꼭대기 btop 기준) · KayKit 투구(사람 머리 꼭대기 htop 기준)를
    개 머리 꼭대기로 옮기고 개 머리 폭만큼 키운다"""
    head_objs = parts.get('head', [])
    lo, hi = _bounds(head_objs)
    s = w * HEAD_W / (hi.x - lo.x)
    c0 = (lo + hi) / 2
    T = Matrix.Translation(hc + Vector((0, 0, HEAD_DZ * w))) @ Matrix.Scale(s, 4) @ Matrix.Translation(-c0)
    for role in ('head', 'ears', 'nose', 'eyes', 'face', 'marks'):
        for o in parts.get(role, []):
            o.matrix_world = T @ o.matrix_world
    tail = parts.get('tail', [])
    if tail:
        if 'root' in tail[0]:   # 새 꼬리 — 뿌리가 원점
            base = Vector(tuple(tail[0]['root']))
        else:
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
