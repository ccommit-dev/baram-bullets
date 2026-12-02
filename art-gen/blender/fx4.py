"""전투 이펙트 3판 (2026-12-02, 사용자 "배경과 이펙트 조금 더 퀄 좋게").
2판(fx2.py)은 속성마다 '고리 + 물방울꼴 입자 + 흰 심' 한 틀에 색만 달라 불 · 물 · 빛 폭발이 같은 모양이었다(장비 때 "계열끼리 모양이 같다" 와 같은 문제).
3판은 속성마다 실루엣이 다르고, 덩어리는 셀 칠 입체(toon 세 단 + 잉크 외곽선 — 캐릭터와 같은 그림결)로 짓는다:
  불  — 불덩이 뭉게(노랑 → 주황 → 빨강)가 바깥으로 부풀어 연기(잿빛 뭉게)로 식는다 + 불티
  물  — 물방울(하이라이트 있는 구슬)이 왕관처럼 튀고 + 물결 고리
  칼  — 얇고 날카로운 초승달 세 겹(흰 날 · 금빛 · 잔상) + 날 끝 반짝
  탄  — 불덩이 머리 + 뒤로 휘는 불꽃 혀 + 연기 꼬리(6칸 고리 반복)
같은 파일명 · 6칸 · 512² 원본 → scripts/assemble-fx.mjs 가 256² 띠로(코드 그대로). 빛살 · 후광은 쓰지 않는다(사용자 "중국 느낌" 거절).
  ART_STYLE=toon blender -b -P art-gen/blender/fx4.py -- burst-fire hit-water slash-default proj-fire
burst-* 는 전장에서 가운데가 마스크로 지워진다(fx-sprites.css:50 — 몬스터를 덮지 않게, 반지름 ~0.37 안은 거의 안 보임) → 볼거리는 0.45~0.95 고리에.
"""
import bpy
import sys
import os
import math
import random
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fx as F
from lib import bcommon as C
from lib import toon as TOON

N = F.N
OUTL = 0.012
_pm = {}


def pmat(col, alpha=1.0, emit=None, es=0.0):
    """셀 칠 재질(toon.apply 가 세 단으로 바꾼다) — alpha < 1 이면 투명과 섞인다"""
    k = (col, round(alpha, 2), emit, es)
    if k not in _pm:
        m = C.principled(f'fx4_{len(_pm)}', col, rough=0.6, coat=0.0, emit=emit, emit_strength=es)
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Alpha'].default_value = alpha
        _pm[k] = m
    return _pm[k]


def ball(name, c, r, mat, squash=(1.0, 0.9, 1.0), outline=OUTL, seg=20):
    o = C.mesh_obj(name, C.ellipsoid(Vector(c), (r * squash[0], r * squash[1], r * squash[2]), seg=seg, rings=max(8, seg // 2)), mat, smooth=True, outline=outline)
    return o


def puff(name, x, z, r, col, rnd, alpha=1.0, y=0.0, lumps=3, emit=None, es=0.0):
    """뭉게 한 덩이 — 둥근 혹 서넛이 겹친 구름 모양"""
    m = pmat(col, alpha, emit, es)
    ol = OUTL if alpha > 0.9 else 0.0
    ball(name, (x, y, z), r, m, outline=ol)
    for k in range(lumps):
        a = rnd.uniform(0, 2 * math.pi)
        d = r * rnd.uniform(0.45, 0.7)
        ball(f'{name}{k}', (x + d * math.cos(a), y + rnd.uniform(-0.02, 0.02), z + d * math.sin(a)), r * rnd.uniform(0.55, 0.75), m, outline=ol)


def drop(name, x, z, r, ang, col, hi='#ffffff', alpha=1.0, stretch=1.6, y=0.0):
    """물방울 — 날아가는 쪽으로 늘어난 구슬 + 흰 반짝"""
    o = ball(name, (0, 0, 0), r, pmat(col, alpha), squash=(stretch, 0.9, 1.0), outline=OUTL if alpha > 0.9 else 0.0, seg=16)
    o.rotation_euler = (0, -ang, 0)
    o.location = (x, y, z)
    F.blob(name + 'h', x - r * 0.3, z + r * 0.35, r * 0.28, F.emit_mat('dh', hi, 4.0, alpha), y=y - r - 0.01, seg=10)
    return o


def ember(name, x, z, s, ang, col, fade=1.0):
    from fx2 import needle
    needle(name + 'i', x, z, ang, s + 0.02, s * 0.3 + 0.012, F.ink_mat(), y=0.01, fade=fade)
    needle(name, x, z, ang, s, s * 0.3, F.emit_mat('em', col, 5.0, fade), y=0.0, fade=fade)


# ── 불 큰 폭발 ──
FIRE = ['#fff3a0', '#ffc22e', '#ff8a1e', '#f0521a', '#b8321c']
SMOKE = ['#7a6a66', '#5e5250', '#4a4040']


def build_burst_fire(_, i):
    t = (i + 1) / N
    rnd = random.Random(910)
    if i == 0:   # 큰 번쩍 — 가운데는 마스크로 가려지니 바깥 테두리 불꽃이 주인공
        F.star('fl', 0, 0, 0.62, F.emit_mat('fl', '#ffe9a0', 5.0, 1.0), points=8, inner=0.45, rot=0.2, y=0.05)
        F.blob('flc', 0, 0, 0.36, F.emit_mat('flc', '#fffbe8', 7.0, 1.0), y=0.04, seg=28)
    n = 11
    for k in range(n):
        a = 2 * math.pi * k / n + rnd.uniform(-0.2, 0.2)
        sp = rnd.uniform(0.85, 1.1)
        d = (0.32 + 0.55 * F.ease_out(t, 2.2)) * sp
        rise = 0.08 * t * t
        r = (0.17 + 0.07 * math.sin(math.pi * min(1, t * 1.3))) * rnd.uniform(0.85, 1.15) * (1 - 0.35 * max(0, t - 0.6) / 0.4)
        heat = min(len(FIRE) - 1, int(t * 4.2 + rnd.uniform(0, 0.8)))
        x, z = d * math.cos(a), d * math.sin(a) + rise
        if t < 0.7:
            puff(f'p{k}', x, z, r, FIRE[heat], rnd, emit=FIRE[max(0, heat - 1)], es=0.6 * (1 - t))
        else:   # 식어 연기
            puff(f'p{k}', x, z + 0.05, r * 1.05, SMOKE[min(2, int((t - 0.7) * 8))], rnd, alpha=1.0 if t < 0.85 else 0.55)
    # 안쪽 고리 뭉게(조금 늦게, 연기 먼저)
    if 1 <= i <= 4:
        for k in range(7):
            a = 2 * math.pi * (k + 0.5) / 7
            d = 0.42 + 0.3 * F.ease_out(t, 2)
            col = SMOKE[0] if i >= 3 else FIRE[3]
            puff(f's{k}', d * math.cos(a), d * math.sin(a) + 0.06 * t, 0.12 * (1.1 - 0.3 * t), col, rnd, alpha=1.0 if i < 4 else 0.6, y=0.06)
    # 불티 — 바깥으로 길게
    for k in range(14):
        a = rnd.uniform(0, 2 * math.pi)
        d = 0.5 + 0.55 * F.ease_out(t, 2) * rnd.uniform(0.8, 1.2)
        fade = 1.0 if t < 0.6 else max(0.0, 1 - (t - 0.6) / 0.45)
        L = 0.16 * (1 - t * 0.6)
        if fade > 0.05:
            ember(f'e{k}', d * math.cos(a), d * math.sin(a) - 0.1 * t * t, L, a, FIRE[1] if k % 2 else FIRE[0], fade)
    # 얇은 충격파 — 1 · 2칸
    if i in (1, 2):
        r0 = 0.62 + 0.25 * i
        w = 0.02 if i == 1 else 0.012
        F.disc_ring('swi', r0 - w - 0.01, r0 + w + 0.01, F.ink_mat(), y=0.08, fade=1.0 if i == 1 else 0.6)
        F.disc_ring('sw', r0 - w, r0 + w, F.emit_mat('sw', FIRE[1], 4.0, 1.0 if i == 1 else 0.6), y=0.07)


# ── 물 작은 타격 ──
WATER = ('#7cd0ff', '#2c8dff', '#e8fbff')


def build_hit_water(_, i):
    t = (i + 1) / N
    rnd = random.Random(77)
    if i == 0:
        F.star('fl', 0, 0, 0.3, F.emit_mat('fl', '#e8fbff', 6.0, 1.0), points=4, inner=0.3, rot=0.6, y=0.05)
        F.blob('flc', 0, 0, 0.14, F.emit_mat('flc', '#ffffff', 7.0, 1.0), y=0.04, seg=20)
    # 왕관 물보라 — 오른쪽 위로 부채꼴(공격이 왼쪽에서 온다)
    for k in range(9):
        a = math.radians(-35 + k * 14 + rnd.uniform(-6, 6))
        v = rnd.uniform(0.7, 1.05)
        d = 0.08 + 0.62 * v * F.ease_out(t, 1.8)
        x, z = d * math.cos(a), d * math.sin(a) - 0.55 * t * t
        r = 0.1 * rnd.uniform(0.8, 1.25) * (1 - 0.45 * t)   # 92px 칸에서 보이게 크게
        vz = math.sin(a) - 1.1 * t
        ang = math.atan2(vz, math.cos(a))
        alpha = 1.0 if t < 0.7 else 0.6
        if r > 0.01:
            drop(f'd{k}', x, z, r, ang, WATER[0] if k % 3 else WATER[1], alpha=alpha)
    # 잔 물방울
    for k in range(10):
        a = rnd.uniform(-1.2, 1.4)
        d = 0.15 + 0.75 * F.ease_out(t, 1.6) * rnd.uniform(0.7, 1.2)
        x, z = d * math.cos(a), d * math.sin(a) - 0.7 * t * t
        if t < 0.95:
            F.blob(f'm{k}i', x, z, 0.022 + 0.008, F.ink_mat(), y=0.01, seg=10)
            F.blob(f'm{k}', x, z, 0.022, F.emit_mat('wm', WATER[2], 3.0, 1.0), y=0.0, seg=10)
    # 물결 고리 — 납작한 타원 두 겹이 퍼진다
    if i >= 1:
        for j, lag in enumerate((0.0, 0.25)):
            tt = max(0.0, t - lag)
            if tt <= 0:
                continue
            R = 0.12 + 0.34 * F.ease_out(tt, 2)
            fade = max(0.0, 1 - tt * 1.15)
            ring_ellipse(f'r{j}', R, 0.03 * fade + 0.008, WATER[0], fade, cx=0.12)


def ring_ellipse(name, R, w, col, fade, flat=0.42, y=0.06, cx=0.0):
    """눕힌 물결 고리(납작한 타원) — 잉크 한 겹 + 빛 한 겹"""
    def one(nm, ww, yy, mat):
        verts, faces, fades = [], [], []
        seg = 64
        for k in range(seg):
            a = 2 * math.pi * k / seg
            for rr in (R - ww, R + ww):
                verts.append((cx + rr * math.cos(a), yy, -0.05 + rr * math.sin(a) * flat))
                fades.append(fade)
        for k in range(seg):
            a, b = 2 * k, 2 * ((k + 1) % seg)
            faces.append((a, a + 1, b + 1, b))
        F.obj_from(nm, verts, faces, fades, mat)
    one(name + 'i', w + 0.012, y + 0.01, F.ink_mat())
    one(name, w, y, F.emit_mat('rg', col, 3.5, 1.0))


# ── 칼 베기 ──
SL = {'default': ('#ffffff', '#ffe08a', '#ffb02e')}


def blade_arc(name, a0, a1, R, w, mat, y, fade_tail=True, sharp=2.2, sym=False):
    """얇고 날카로운 초승달 — 머리(a1)가 뾰족, 가운데 뒤쪽이 가장 굵다"""
    verts, faces, fades = [], [], []
    n = 72
    for k in range(n + 1):
        t = k / n
        a = a0 + (a1 - a0) * t
        hw = w * (math.sin(math.pi * t) ** 0.7 if sym else (t ** 1.4) * min(1.0, (1 - t) * 7.0))   # 꼬리는 실처럼 가늘고 머리 바로 뒤가 가장 굵다 · 끝은 뾰족(예전 가운데 굵은 꼴은 바나나로 읽혔다)
        for rr in (R - hw * 0.4, R + hw):
            verts.append((rr * math.cos(a), y, rr * math.sin(a)))
            fades.append(t ** 0.6 if fade_tail else 1.0)
    for k in range(n):
        faces.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2))
    return F.obj_from(name, verts, faces, fades, mat)


def build_slash(fx, i):
    edge, mid, glow = SL[fx]
    t = (i + 1) / N
    head = -1.3 + 3.0 * F.ease_out(min(1, t * 1.5), 2.4)
    tail = -1.3 + 3.0 * F.ease_out(max(0, t * 1.5 - 0.6), 2)
    fade = 1.0 if t < 0.66 else max(0.0, 1 - (t - 0.66) / 0.36)
    R = 0.78
    if head - tail < 0.05:
        return
    # 잔상 두 겹(안쪽 · 늦게) → 본 날(잉크 · 금빛 · 흰 날)
    for j, (dr, lag, al) in enumerate(((-0.12, 0.35, 0.45), (-0.24, 0.6, 0.25))):
        h2 = head - lag
        if h2 - tail > 0.1:
            blade_arc(f'ghost{j}', tail, h2, R + dr, 0.12, F.emit_mat(f'gh{j}', glow, 2.6, al * fade), 0.03 + j * 0.01)
    blade_arc('ink', tail - 0.02, head + 0.02, R, 0.26 + 0.035, F.ink_mat(), 0.02)
    blade_arc('glow', tail, head, R, 0.26, F.emit_mat('sg', glow, 3.6, fade), 0.01)
    blade_arc('mid', tail + 0.03, head, R + 0.03, 0.16, F.emit_mat('sm', mid, 4.6, fade), 0.0)
    blade_arc('edge', tail + 0.06, head, R + 0.09, 0.05, F.emit_mat('se', edge, 7.0, fade), -0.01, fade_tail=False)
    # 날 끝 반짝 + 튀는 불티
    hx, hz = (R + 0.05) * math.cos(head), (R + 0.05) * math.sin(head)
    if i <= 3:
        s = 0.12 if i in (1, 2) else 0.08
        F.star('tipi', hx, hz, s + 0.02, F.ink_mat(), points=4, inner=0.22, rot=0.4, y=-0.015)
        F.star('tip', hx, hz, s, F.emit_mat('tp', edge, 7.0, 1.0), points=4, inner=0.22, rot=0.4, y=-0.02)
    rnd = random.Random(31 + i)
    for k in range(4 if i <= 3 else 2):
        a = head - rnd.uniform(0.1, 0.9)
        rr = R + rnd.uniform(0.05, 0.25)
        ember(f'sp{k}', rr * math.cos(a), rr * math.sin(a), 0.1 * fade + 0.02, a + math.pi / 2, mid, fade)


# ── 불 탄 ──
def build_proj_fire(_, i):
    rnd = random.Random(500 + i)
    hx = 0.4
    ph = i / N * 2 * math.pi
    # 연기 꼬리(뒤쪽 · 어두운 뭉게, 칸마다 흘러간다)
    for k in range(4):
        x = hx - 0.55 - k * 0.17 - (i % 3) * 0.05
        z = 0.03 * math.sin(ph + k) + 0.04 * k * 0.3
        puff(f'sm{k}', x, z, 0.07 + 0.015 * k, SMOKE[min(2, k // 2)], rnd, alpha=0.9 - 0.18 * k, y=0.08, lumps=2)
    # 불꽃 혀 — 머리 뒤로 휘며 가늘어지는 덩이 줄
    for j, (dz, ln) in enumerate(((0.06, 0.55), (-0.06, 0.5), (0.0, 0.7))):
        for k in range(6):
            u = k / 5
            x = hx - 0.08 - ln * u
            z = dz * (1 + u) + 0.04 * math.sin(ph * 1.5 + u * 5 + j)
            r = 0.12 * (1 - u * 0.8)
            col = FIRE[min(4, 1 + int(u * 3.5))]
            ball(f't{j}{k}', (x, 0.04 + 0.002 * k, z), r, pmat(col, emit=col, es=0.5), outline=OUTL if r > 0.04 else 0.0, seg=14)
    # 머리 — 불덩이(셀) + 밝은 심
    ball('head', (hx, 0, 0), 0.17, pmat(FIRE[1], emit=FIRE[1], es=0.6), seg=24)
    ball('headc', (hx + 0.03, -0.12, 0.03), 0.1, pmat(FIRE[0], emit=FIRE[0], es=1.6), outline=0.0, seg=18)
    for k in range(5):   # 머리 둘레 날름거리는 혀
        a = math.pi * 0.5 + k * 0.25 + 0.15 * math.sin(ph + k)
        F.flame(f'fh{k}', hx + math.cos(a) * 0.15, math.sin(a) * 0.15, 0.13, 0.055, a - math.pi / 2, F.emit_mat('fh', FIRE[2], 4.2, 1.0), y=0.02)
    for k in range(4):
        x = hx - rnd.uniform(0.2, 0.9)
        ember(f'e{k}', x, rnd.uniform(-0.15, 0.15), 0.07, math.pi + rnd.uniform(-0.3, 0.3), FIRE[0], 0.9)


# ── 나머지 속성 — 같은 그림결, 속성마다 다른 실루엣 ──
import bmesh
SL.update({'crimson': ('#ffffff', '#ff8a9a', '#e11d48'), 'glacier': ('#ffffff', '#bff0ff', '#38bdf8'),
           'solar': ('#ffffff', '#fff3a8', '#f59e0b'), 'season': ('#ffffff', '#f0c8ff', '#a855f7')})
EARTH = ['#c8a070', '#9a6a3a', '#6b4f3a']
DUST = ['#e8d4b0', '#cbb08a', '#a8906e']
WIND = ['#e6fff6', '#67e8c9', '#10b981']
LEAF = ['#7ac04a', '#4f9a3a']
LIGHT = ['#ffffff', '#fff3a0', '#facc15']
BLADE = ['#ffffff', '#e6ecf5', '#aab6c8']
ICE = ['#f0fdff', '#bff4ff', '#67e8f9']
POISON = ['#ecfccb', '#a3e635', '#65a30d', '#7c3aed']
SHADOW = ['#ede9fe', '#a78bfa', '#6d28d9', '#2e1065']


def rock(name, x, z, r, rot, col, y=0.0, seed=0, alpha=1.0):
    """각진 돌(셀) — 깎은 이십면체를 비틀어 면이 보이게"""
    rnd = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r)
    for v in bm.verts:
        v.co *= rnd.uniform(0.78, 1.12)
        v.co.z *= 0.8
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(pmat(col, alpha))
    o.location = (x, y, z)
    o.rotation_euler = (rot * 0.7, rot, rot * 0.4)
    if alpha > 0.9:
        C.add_outline(o, OUTL)
    return o


def shard(name, x, z, L, w, ang, col, y=0.0, alpha=1.0, emit=None, es=0.0):
    """길쭉한 수정 · 쇳조각(셀, 면이 보이는 팔면체)"""
    ca, sa = math.cos(ang), math.sin(ang)
    pts = [(L, 0, 0), (-L * 0.45, 0, 0), (0.1 * L, w, 0), (0.1 * L, -w, 0), (0.1 * L, 0, w * 0.9), (0.1 * L, 0, -w * 0.9)]
    verts = [(x + px * ca - pz * sa, y + py, z + px * sa + pz * ca) for px, py, pz in pts]
    faces = [(0, 2, 4), (0, 4, 3), (0, 3, 5), (0, 5, 2), (1, 4, 2), (1, 3, 4), (1, 5, 3), (1, 2, 5)]
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(pmat(col, alpha, emit, es))
    if alpha > 0.9:
        C.add_outline(o, OUTL * 0.8)
    return o


def leaf(name, x, z, s, ang, fade=1.0):
    pts = []
    for k in range(13):
        u = k / 12
        pts.append((s * (u * 2 - 1), s * 0.42 * math.sin(math.pi * u)))
    pts += [(s * (u * 2 - 1), -s * 0.42 * math.sin(math.pi * u)) for u in [k / 12 for k in range(11, 0, -1)]]
    ca, sa = math.cos(ang), math.sin(ang)
    v = [(x + px * ca - pz * sa, 0.0, z + px * sa + pz * ca) for px, pz in pts]
    vi = [(x + px * 1.25 * ca - pz * 1.4 * sa, 0.01, z + px * 1.25 * sa + pz * 1.4 * ca) for px, pz in pts]
    F.obj_from(name + 'i', [(x, 0.01, z)] + vi, [(0, 1 + k, 1 + (k + 1) % len(vi)) for k in range(len(vi))], [fade] * (len(vi) + 1), F.ink_mat())
    F.obj_from(name, [(x, 0.0, z)] + v, [(0, 1 + k, 1 + (k + 1) % len(v)) for k in range(len(v))], [fade] * (len(v) + 1), F.emit_mat('lf', LEAF[sum(map(ord, name)) % 2], 1.6, 1.0))


def sparkle(name, x, z, s, col, rot=0.0, fade=1.0, y=0.0):
    """네 갈래 반짝(잉크 테두리) — 빛살이 아니라 짧은 별"""
    F.star(name + 'i', x, z, s + 0.025, F.ink_mat(), points=4, inner=0.26, rot=rot, y=y + 0.01, fade=fade)
    F.star(name, x, z, s, F.emit_mat('sk', col, 2.2, fade), points=4, inner=0.26, rot=rot, y=y, fade=fade)   # 2.2 — 5.5 는 흰색으로 날아가 hue-rotate(마법탄 보라)가 안 먹었다
    F.blob(name + 'c', x, z, s * 0.22, F.emit_mat('skc', '#ffffff', 7.0, fade), y=y - 0.01, seg=10)


def swirl(name, cx, cz, r0, r1, a0, sweep, w, col, fade=1.0, y=0.0):
    """감기는 바람 띠 — 반지름이 r0→r1 로 벌어지는 나선, 꼬리가 가늘다"""
    verts, faces, fades = [], [], []
    n = 40
    for k in range(n + 1):
        u = k / n
        a = a0 + sweep * u
        rr = r0 + (r1 - r0) * u
        hw = w * math.sin(math.pi * u) ** 0.7
        for d in (-hw, hw):
            verts.append((cx + (rr + d) * math.cos(a), y, cz + (rr + d) * math.sin(a)))
            fades.append(fade * (0.3 + 0.7 * u))
    for k in range(n):
        faces.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2))
    vi = []
    for k in range(n + 1):
        u = k / n
        a = a0 + sweep * u
        rr = r0 + (r1 - r0) * u
        hw = w * math.sin(math.pi * u) ** 0.7 + 0.012
        for d in (-hw, hw):
            vi.append((cx + (rr + d) * math.cos(a), y + 0.01, cz + (rr + d) * math.sin(a)))
    F.obj_from(name + 'i', vi, faces, fades, F.ink_mat())
    F.obj_from(name, verts, faces, fades, F.emit_mat('sw' + col, col, 3.4, 1.0))


def zigzag(name, x0, z0, x1, z1, col, rnd, w=0.03, n=6, fade=1.0, y=0.0):
    pts = [(x0, z0)]
    for k in range(1, n):
        u = k / n
        dx, dz = x1 - x0, z1 - z0
        L = math.hypot(dx, dz)
        nx, nz = -dz / L, dx / L
        off = rnd.uniform(-0.09, 0.09)
        pts.append((x0 + dx * u + nx * off, z0 + dz * u + nz * off))
    pts.append((x1, z1))
    for j, (ww, yy, mat) in enumerate(((w + 0.016, y + 0.01, F.ink_mat()), (w, y, F.emit_mat('zz', col, 5.0, fade)), (w * 0.35, y - 0.01, F.emit_mat('zc', '#ffffff', 7.0, fade)))):
        for k, ((ax, az), (bx, bz)) in enumerate(zip(pts, pts[1:])):
            L = math.hypot(bx - ax, bz - az)
            nx, nz = -(bz - az) / L * ww / 2, (bx - ax) / L * ww / 2
            ex, ez = (bx - ax) / L * ww * 0.3, (bz - az) / L * ww * 0.3
            v = [(ax - nx - ex, yy, az - nz - ez), (bx - nx + ex, yy, bz - nz + ez), (bx + nx + ex, yy, bz + nz + ez), (ax + nx - ex, yy, az + nz - ez)]
            F.obj_from(f'{name}{j}_{k}', v, [(0, 1, 2, 3)], [fade] * 4, mat)


def flash_star(i, s, core, glow, points=4, rot=0.6):
    """첫 칸 번쩍 — 납작한 별 + 흰 심(빛살 아님)"""
    F.star('fli', 0, 0, s + 0.03, F.ink_mat(), points=points, inner=0.3, rot=rot, y=0.06)
    F.star('fl', 0, 0, s, F.emit_mat('fl', glow, 5.0, 1.0), points=points, inner=0.3, rot=rot, y=0.05)
    F.blob('flc', 0, 0, s * 0.4, F.emit_mat('flc', core, 7.0, 1.0), y=0.04, seg=20)


def _t(i):
    return (i + 1) / N


def _fade(t, start=0.6):
    return 1.0 if t < start else max(0.0, 1 - (t - start) / (1.05 - start))


# 큰 폭발(burst-*) — 볼거리는 반지름 0.45~0.95(가운데는 전장에서 마스크)
def build_burst(el, i):
    if el == 'fire':
        return build_burst_fire(el, i)
    t, rnd = _t(i), random.Random(sum(map(ord, 'b' + el)))
    fade = _fade(t, 0.55)
    if el == 'water':   # 물기둥 왕관 + 퍼지는 물결 고리(셀 토러스) + 물보라
        if i == 0:
            flash_star(i, 0.5, '#ffffff', '#bfefff', points=8, rot=0.2)
        R = 0.4 + 0.45 * F.ease_out(t, 2)
        o = C.mesh_obj('wave', C.torus(Vector((0, 0, 0)), R, 0.07 * (1.15 - t), rot=None, seg=48, ring=10), pmat(WATER[0], 1.0 if t < 0.8 else 0.6), smooth=True, outline=OUTL)
        o.rotation_euler = (math.radians(68), 0, 0)
        for k in range(14):
            a = 2 * math.pi * k / 14 + rnd.uniform(-0.15, 0.15)
            d = 0.35 + 0.55 * F.ease_out(t, 1.8) * rnd.uniform(0.85, 1.15)
            x, z = d * math.cos(a), d * math.sin(a) + 0.25 * t - 0.6 * t * t
            vx, vz = math.cos(a), math.sin(a) + 0.25 - 1.2 * t
            r = 0.085 * rnd.uniform(0.8, 1.2) * (1 - 0.4 * t)
            drop(f'd{k}', x, z, r, math.atan2(vz, vx), WATER[0] if k % 3 else WATER[1], alpha=1.0 if t < 0.75 else 0.6)
        for k in range(16):
            a = rnd.uniform(0, 2 * math.pi)
            d = 0.5 + 0.5 * F.ease_out(t, 1.6) * rnd.uniform(0.8, 1.2)
            if fade > 0.05:
                F.blob(f'm{k}i', d * math.cos(a), d * math.sin(a) - 0.3 * t * t, 0.03, F.ink_mat(), y=0.01, seg=10)
                F.blob(f'm{k}', d * math.cos(a), d * math.sin(a) - 0.3 * t * t, 0.022, F.emit_mat('wm', WATER[2], 3.0, fade), y=0.0, seg=10)
    elif el == 'earth':   # 돌덩이가 튀고 흙먼지 고리가 부푼다
        if i == 0:
            flash_star(i, 0.48, '#fff6d8', '#ffd08a', points=6, rot=0.3)
        for k in range(10):
            a = 2 * math.pi * k / 10 + rnd.uniform(-0.2, 0.2)
            d = 0.4 + 0.5 * F.ease_out(t, 2) * rnd.uniform(0.8, 1.15)
            x, z = d * math.cos(a), d * math.sin(a) + 0.3 * t - 0.8 * t * t
            if t < 0.95:
                rock(f'r{k}', x, z, 0.1 * rnd.uniform(0.75, 1.3) * (1 - 0.3 * t), k + t * 4, EARTH[k % 3], y=0.0, seed=k)
        for k in range(9):
            a = 2 * math.pi * (k + 0.5) / 9
            d = 0.5 + 0.35 * F.ease_out(t, 2)
            puff(f'du{k}', d * math.cos(a), d * math.sin(a) * 0.8 + 0.05 * t, 0.13 * (0.7 + 0.6 * t), DUST[min(2, int(t * 3))], rnd, alpha=1.0 if t < 0.7 else 0.55, y=0.08)
    elif el == 'wind':   # 감기는 바람 띠 셋 + 흩날리는 잎
        if i == 0:
            flash_star(i, 0.44, '#ffffff', WIND[0], points=4)
        for k in range(4):
            a0 = 2 * math.pi * k / 4 + t * 2.2
            swirl(f's{k}', 0, 0, 0.3 + 0.2 * t, 0.62 + 0.3 * t, a0, 2.4, 0.07 * (1.1 - 0.5 * t), WIND[1] if k % 2 else WIND[2], fade)
        for k in range(8):
            a = 2 * math.pi * k / 8 + t * 1.5 + rnd.uniform(-0.2, 0.2)
            d = 0.45 + 0.45 * F.ease_out(t, 1.8)
            if fade > 0.05:
                leaf(f'l{k}', d * math.cos(a), d * math.sin(a), 0.07, a + t * 4 + k, fade)
    elif el == 'blade':   # 엇갈린 베기 둘 + 쇳조각
        if i == 0:
            flash_star(i, 0.42, '#ffffff', '#e6ecf5', points=4, rot=0.78)
        for j, base in enumerate((math.radians(35), math.radians(145))):
            L = (0.45 + 0.5 * F.ease_out(min(1, t * 1.6), 2)) * (1 if t < 0.7 else 1.05)
            w = 0.07 * fade + 0.01
            ca, sa = math.cos(base), math.sin(base)
            for (ww, yy, mat) in ((w + 0.02, 0.03, F.ink_mat()), (w, 0.02, F.emit_mat('bx', '#ffe08a', 4.0, fade)), (w * 0.4, 0.01, F.emit_mat('bxc', '#ffffff', 7.0, fade))):
                v = [(-ca * L, yy, -sa * L), (-sa * ww, yy, ca * ww), (ca * L, yy, sa * L), (sa * ww, yy, -ca * ww)]
                F.obj_from(f'x{j}{ww}', v, [(0, 1, 2, 3)], [fade] * 4, mat)
        for k in range(10):
            a = rnd.uniform(0, 2 * math.pi)
            d = 0.4 + 0.55 * F.ease_out(t, 2) * rnd.uniform(0.8, 1.2)
            if t < 0.95:
                shard(f'sh{k}', d * math.cos(a), d * math.sin(a) - 0.3 * t * t, 0.09 * (1 - 0.3 * t), 0.03, a + t * 3, BLADE[k % 3], alpha=1.0 if t < 0.75 else 0.6)
    else:   # light — 별 반짝이 고리 + 잔 반짝 (빛살 없음)
        if i == 0:
            flash_star(i, 0.5, '#ffffff', LIGHT[1], points=4, rot=0.0)
        for k in range(9):
            a = 2 * math.pi * k / 9 + t * 0.6
            d = 0.4 + 0.45 * F.ease_out(t, 2)
            s = 0.1 * (1.2 - 0.6 * t) * (1.25 if k % 3 == 0 else 1.0)
            if fade > 0.05:
                sparkle(f'st{k}', d * math.cos(a), d * math.sin(a), s, LIGHT[2] if k % 2 else LIGHT[1], rot=t * 1.2, fade=fade)
        for k in range(12):
            a = rnd.uniform(0, 2 * math.pi)
            d = 0.55 + 0.4 * F.ease_out(t, 1.5) * rnd.uniform(0.8, 1.2)
            if fade > 0.05:
                F.blob(f'g{k}', d * math.cos(a), d * math.sin(a), 0.022, F.emit_mat('lg', '#ffffff', 6.0, fade), y=-0.01, seg=10)
    # 공통 — 얇은 충격파 한 번(1 · 2칸)
    if i in (1, 2) and el != 'water':
        col = {'earth': DUST[0], 'wind': WIND[1], 'blade': '#e6ecf5', 'light': LIGHT[1]}[el]
        r0 = 0.6 + 0.25 * i
        w = 0.018 if i == 1 else 0.01
        F.disc_ring('swi', r0 - w - 0.01, r0 + w + 0.01, F.ink_mat(), y=0.09, fade=1.0 if i == 1 else 0.6)
        F.disc_ring('sw', r0 - w, r0 + w, F.emit_mat('sw', col, 4.0, 1.0 if i == 1 else 0.6), y=0.08)


# 작은 타격(hit-*) — 오른쪽(+x)으로 튄다, 칸 92px
def build_hit(el, i):
    if el == 'water':
        return build_hit_water(el, i)
    t, rnd = _t(i), random.Random(sum(map(ord, 'h' + el)))
    fade = _fade(t, 0.5)
    core = {'fire': '#fff3a0', 'earth': '#fff3d0', 'wind': WIND[0], 'blade': '#ffffff', 'light': '#ffffff'}[el]
    glow = {'fire': FIRE[1], 'earth': '#ffd08a', 'wind': WIND[1], 'blade': '#ffe08a', 'light': LIGHT[1]}[el]
    if i == 0:
        flash_star(i, 0.3, core, glow, points=4, rot=0.6)
    elif i == 1:
        flash_star(i, 0.16, core, glow, points=4, rot=0.2)
    for k in range(6):
        a = rnd.uniform(-1.0, 1.1)
        d = 0.1 + 0.6 * F.ease_out(t, 2) * rnd.uniform(0.75, 1.15)
        x, z = d * math.cos(a), d * math.sin(a)
        s = 0.1 * rnd.uniform(0.8, 1.2) * (1 - 0.5 * t)
        if fade < 0.05:
            continue
        if el == 'fire':
            puff(f'p{k}', x, z + 0.15 * t, s * 1.1, FIRE[min(4, int(t * 4.5) + k % 2)] if t < 0.75 else SMOKE[0], rnd, alpha=1.0 if t < 0.8 else 0.6, lumps=2,
                 emit=FIRE[1] if t < 0.5 else None, es=0.5 if t < 0.5 else 0.0)
        elif el == 'earth':
            rock(f'r{k}', x, z + 0.25 * t - 0.9 * t * t, s * 0.9, k + t * 5, EARTH[k % 3], seed=k)
            if k < 3:
                puff(f'du{k}', x * 0.6, z * 0.6, s * 1.2 * (0.6 + t), DUST[min(2, int(t * 3))], rnd, alpha=1.0 if t < 0.7 else 0.5, lumps=2, y=0.08)
        elif el == 'wind':
            if k < 3:
                swirl(f's{k}', x * 0.4, z * 0.4, 0.12, 0.3 + 0.1 * t, a - 1.2 + t * 2, 2.0, 0.045, WIND[1] if k % 2 else WIND[2], fade)
            elif k < 5:
                leaf(f'l{k}', x, z, 0.06, a + t * 5 + k, fade)
        elif el == 'blade':
            ember(f'n{k}', x, z - 0.2 * t * t, 0.18 * (1 - 0.6 * t) + 0.03, a, '#ffe08a' if k % 2 else '#ffffff', fade)
            if k < 3:
                shard(f'sh{k}', x * 1.1, z * 1.1 - 0.3 * t * t, 0.07, 0.025, a + t * 4, BLADE[k % 3], alpha=1.0 if t < 0.75 else 0.6)
        else:
            sparkle(f'st{k}', x, z, s * 0.9, LIGHT[2] if k % 2 else LIGHT[1], rot=t + k, fade=fade)


# 명중(impact-*) — 사냥터 평타(76px) · 성문 방어 캔버스 명중. 가운데에서 사방으로
IMPACT_EL = {'blade': 'blade', 'fire': 'fire', 'wind': 'wind', 'earth': 'earth', 'light': 'light', 'water': 'water'}


def build_impact(el, i):
    t, rnd = _t(i), random.Random(sum(map(ord, 'i' + el)))
    fade = _fade(t, 0.5)
    if el in ('crit',):   # 치명 — 붉은 X 베기 + 흰 번쩍 + 쇳조각(다른 속성과 실루엣이 확 다르게)
        if i <= 1:
            flash_star(i, 0.5 if i == 0 else 0.3, '#ffffff', '#ffd0dc', points=4, rot=0.78)
        for j, base in enumerate((math.radians(40), math.radians(140))):
            L = 0.35 + 0.5 * F.ease_out(min(1, t * 1.8), 2)
            w = 0.09 * fade + 0.01
            ca, sa = math.cos(base), math.sin(base)
            for (ww, yy, mat) in ((w + 0.025, 0.03, F.ink_mat()), (w, 0.02, F.emit_mat('cx', '#e11d48', 4.5, fade)), (w * 0.4, 0.01, F.emit_mat('cxc', '#ffe4ea', 7.0, fade))):
                v = [(-ca * L, yy, -sa * L), (-sa * ww, yy, ca * ww), (ca * L, yy, sa * L), (sa * ww, yy, -ca * ww)]
                F.obj_from(f'x{j}{ww}', v, [(0, 1, 2, 3)], [fade] * 4, mat)
        for k in range(8):
            a = rnd.uniform(0, 2 * math.pi)
            d = 0.3 + 0.5 * F.ease_out(t, 2)
            if t < 0.95:
                shard(f'sh{k}', d * math.cos(a), d * math.sin(a), 0.08, 0.028, a + t * 3, ['#ffe4ea', '#ff8a9a', '#e11d48'][k % 3], alpha=1.0 if t < 0.75 else 0.6)
        return
    if el == 'warcry':   # 함성 — 겹겹이 퍼지는 소리 고리(초승달 호) + 별
        for j in range(3):
            tt = t - j * 0.18
            if tt <= 0:
                continue
            R = 0.2 + 0.7 * F.ease_out(tt, 2)
            f2 = max(0.0, 1 - tt * 1.1)
            for side in (0, math.pi):
                blade_arc(f'w{j}{side}i', side - 0.8, side + 0.8, R, 0.07 * f2 + 0.02, F.ink_mat(), 0.02, fade_tail=False, sym=True)
                blade_arc(f'w{j}{side}', side - 0.78, side + 0.78, R, 0.07 * f2, F.emit_mat('wc', '#f97316', 4.0, f2), 0.01, fade_tail=False, sym=True)
        for k in range(5):
            a = 2 * math.pi * k / 5 + 0.3
            d = 0.35 + 0.45 * F.ease_out(t, 2)
            if fade > 0.05:
                sparkle(f's{k}', d * math.cos(a), d * math.sin(a), 0.08, '#ffd34d', rot=a, fade=fade)
        return
    if el == 'ice':   # 얼음 — 수정 가시가 사방으로 돋고 서리 김
        if i == 0:
            flash_star(i, 0.36, '#ffffff', ICE[1], points=6, rot=0.0)
        for k in range(9):
            a = 2 * math.pi * k / 9 + rnd.uniform(-0.15, 0.15)
            grow = F.ease_out(min(1, t * 2.2), 2)
            L = (0.18 + 0.2 * rnd.random()) * grow
            d = 0.12 + L * 0.6
            if L > 0.02:
                shard(f'ic{k}', d * math.cos(a), d * math.sin(a), L, 0.06, a, ICE[k % 3], alpha=1.0 if t < 0.8 else 0.6, emit=ICE[0], es=0.4)
        for k in range(5):
            a = rnd.uniform(0, 2 * math.pi)
            puff(f'fr{k}', 0.4 * math.cos(a) * t, 0.4 * math.sin(a) * t, 0.1 * (0.5 + t), '#e8f8ff', rnd, alpha=0.9 if t < 0.6 else 0.5, lumps=2, y=0.1)
        return
    if el == 'bolt':   # 번개 — 꺾인 번갯불 서넛 + 불티
        if i <= 1:
            flash_star(i, 0.42 if i == 0 else 0.25, '#ffffff', '#fff3a0', points=4, rot=0.3)
        if t < 0.8:
            for k in range(4):
                a = 2 * math.pi * k / 4 + rnd.uniform(-0.4, 0.4) + i * 0.7
                L = 0.35 + 0.45 * rnd.random()
                zigzag(f'z{k}', 0.05 * math.cos(a), 0.05 * math.sin(a), L * math.cos(a), L * math.sin(a), '#facc15', random.Random(k * 7 + i), w=0.035, fade=fade)
        for k in range(6):
            a = rnd.uniform(0, 2 * math.pi)
            d = 0.3 + 0.5 * F.ease_out(t, 2)
            if fade > 0.05:
                ember(f'e{k}', d * math.cos(a), d * math.sin(a), 0.1, a, '#fff3a0', fade)
        return
    if el == 'poison':   # 독 — 부글부글 거품(셀 구슬)이 부풀어 터지고 보랏빛 연기
        for k in range(9):
            a = rnd.uniform(0, 2 * math.pi)
            d = rnd.uniform(0.05, 0.45) * (0.5 + t)
            r = rnd.uniform(0.06, 0.13) * (0.6 + 0.6 * math.sin(math.pi * min(1, t + rnd.uniform(0, 0.3))))
            pop = t > 0.55 + 0.4 * rnd.random()
            if not pop and r > 0.02:
                ball(f'b{k}', (d * math.cos(a), 0, d * math.sin(a) + 0.15 * t), r, pmat(POISON[1 + k % 2], 0.95))
                F.blob(f'bh{k}', d * math.cos(a) - r * 0.3, d * math.sin(a) + 0.15 * t + r * 0.3, r * 0.25, F.emit_mat('bh', '#ffffff', 4.0, 1.0), y=-r - 0.01, seg=8)
            elif pop and fade > 0.05:
                F.disc_ring(f'pp{k}', r * 1.2, r * 1.2 + 0.015, F.emit_mat('pp', POISON[1], 3.5, fade), y=0.0)
        for k in range(4):
            a = 2 * math.pi * k / 4 + 0.4
            puff(f'sm{k}', 0.35 * math.cos(a) * t, 0.3 * math.sin(a) * t + 0.1 * t, 0.12 * (0.5 + t), POISON[3] if k % 2 else '#8b5cf6', rnd, alpha=0.85 if t < 0.6 else 0.45, lumps=2, y=0.1)
        return
    if el == 'shadow':   # 그림자 — 검보라 연기 갈퀴 + 보랏빛 조각
        if i == 0:
            flash_star(i, 0.34, SHADOW[0], SHADOW[1], points=6, rot=0.2)
        for k in range(6):
            a = 2 * math.pi * k / 6 + 0.2
            d = 0.15 + 0.4 * F.ease_out(t, 2)
            puff(f'sm{k}', d * math.cos(a), d * math.sin(a) + 0.08 * t, 0.12 * (0.7 + 0.5 * t), SHADOW[3] if k % 2 else SHADOW[2], rnd, alpha=1.0 if t < 0.7 else 0.5, lumps=2, y=0.06,
                 emit=SHADOW[2], es=0.3)
        for k in range(7):
            a = rnd.uniform(0, 2 * math.pi)
            d = 0.3 + 0.55 * F.ease_out(t, 2)
            if t < 0.95:
                shard(f'sh{k}', d * math.cos(a), d * math.sin(a), 0.08, 0.028, a, SHADOW[1 + k % 2], alpha=1.0 if t < 0.75 else 0.6, emit=SHADOW[1], es=0.5)
        return
    # 기본 여섯 속성 — 작은 타격(hit)을 사방으로 퍼지게 한 판
    if el == 'water':
        if i == 0:
            flash_star(i, 0.3, '#ffffff', '#bfefff', points=6)
        for k in range(10):
            a = 2 * math.pi * k / 10 + rnd.uniform(-0.2, 0.2)
            d = 0.1 + 0.55 * F.ease_out(t, 1.8) * rnd.uniform(0.85, 1.15)
            x, z = d * math.cos(a), d * math.sin(a) - 0.4 * t * t
            r = 0.08 * rnd.uniform(0.8, 1.2) * (1 - 0.45 * t)
            drop(f'd{k}', x, z, r, math.atan2(math.sin(a) - 1.0 * t, math.cos(a)), WATER[0] if k % 3 else WATER[1], alpha=1.0 if t < 0.75 else 0.6)
        return
    if el == 'fire':
        if i == 0:
            flash_star(i, 0.32, '#fff3a0', FIRE[1], points=6)
        for k in range(8):
            a = 2 * math.pi * k / 8 + rnd.uniform(-0.2, 0.2)
            d = 0.12 + 0.45 * F.ease_out(t, 2)
            heat = min(4, int(t * 4.5 + rnd.uniform(0, 0.6)))
            puff(f'p{k}', d * math.cos(a), d * math.sin(a) + 0.08 * t, 0.12 * (1 - 0.3 * t), FIRE[heat] if t < 0.75 else SMOKE[0], rnd, alpha=1.0 if t < 0.85 else 0.55, lumps=2,
                 emit=FIRE[1] if t < 0.5 else None, es=0.5 if t < 0.5 else 0.0)
        return
    if el == 'earth':
        if i == 0:
            flash_star(i, 0.3, '#fff6d8', '#ffd08a', points=6)
        for k in range(8):
            a = 2 * math.pi * k / 8 + rnd.uniform(-0.25, 0.25)
            d = 0.12 + 0.5 * F.ease_out(t, 2)
            if t < 0.95:
                rock(f'r{k}', d * math.cos(a), d * math.sin(a) + 0.2 * t - 0.7 * t * t, 0.08 * rnd.uniform(0.8, 1.3), k + t * 4, EARTH[k % 3], seed=k)
        for k in range(5):
            a = 2 * math.pi * (k + 0.5) / 5
            puff(f'du{k}', 0.3 * math.cos(a) * (0.4 + t), 0.25 * math.sin(a) * (0.4 + t), 0.11 * (0.6 + 0.6 * t), DUST[min(2, int(t * 3))], rnd, alpha=1.0 if t < 0.7 else 0.5, lumps=2, y=0.08)
        return
    if el == 'wind':
        if i == 0:
            flash_star(i, 0.28, '#ffffff', WIND[0], points=4)
        for k in range(3):
            swirl(f's{k}', 0, 0, 0.12 + 0.1 * t, 0.42 + 0.25 * t, 2 * math.pi * k / 3 + t * 2.5, 2.3, 0.06 * (1.1 - 0.5 * t), WIND[1] if k % 2 else WIND[2], fade)
        for k in range(5):
            a = 2 * math.pi * k / 5 + t * 2
            d = 0.3 + 0.35 * F.ease_out(t, 1.8)
            if fade > 0.05:
                leaf(f'l{k}', d * math.cos(a), d * math.sin(a), 0.065, a + t * 4 + k, fade)
        return
    if el == 'light':
        if i == 0:
            flash_star(i, 0.34, '#ffffff', LIGHT[1], points=4, rot=0.0)
        for k in range(7):
            a = 2 * math.pi * k / 7 + t * 0.5
            d = 0.18 + 0.45 * F.ease_out(t, 2)
            if fade > 0.05:
                sparkle(f'st{k}', d * math.cos(a), d * math.sin(a), 0.09 * (1.2 - 0.6 * t), LIGHT[2] if k % 2 else LIGHT[1], rot=t + k, fade=fade)
        return
    # blade — 쇳소리 번쩍(X) + 쇳조각 + 불티
    if i <= 1:
        flash_star(i, 0.34 if i == 0 else 0.2, '#ffffff', '#e6ecf5', points=4, rot=0.78)
    for k in range(7):
        a = rnd.uniform(0, 2 * math.pi)
        d = 0.15 + 0.5 * F.ease_out(t, 2) * rnd.uniform(0.8, 1.2)
        if fade > 0.05:
            ember(f'n{k}', d * math.cos(a), d * math.sin(a), 0.14 * (1 - 0.5 * t) + 0.03, a, '#ffe08a' if k % 2 else '#ffffff', fade)
        if k < 4 and t < 0.95:
            shard(f'sh{k}', d * 1.1 * math.cos(a + 0.5), d * 1.1 * math.sin(a + 0.5), 0.07, 0.025, a + t * 4, BLADE[k % 3], alpha=1.0 if t < 0.75 else 0.6)


# 탄(proj-*) — 오른쪽으로 난다, 6칸 고리 반복
def build_proj(el, i):
    if el == 'fire':
        return build_proj_fire(el, i)
    rnd = random.Random(700 + i + len(el))
    hx = 0.4
    ph = i / N * 2 * math.pi
    if el == 'water':   # 물 구슬 + 휘감는 물줄기 + 물방울 꼬리
        ball('head', (hx, 0, 0), 0.17, pmat(WATER[0], 0.95), seg=24)
        F.blob('hh', hx - 0.05, 0.06, 0.05, F.emit_mat('hh', '#ffffff', 5.0, 1.0), y=-0.2, seg=12)
        for j in range(2):
            swirl(f'sw{j}', hx - 0.02, 0, 0.19, 0.22, ph + j * math.pi + math.pi * 0.5, 2.6, 0.03, WATER[1] if j else WATER[0], 1.0, y=-0.01)
        for k in range(6):
            u = (k + (i % 2) * 0.5) / 6
            x = hx - 0.25 - u * 0.75
            z = 0.06 * math.sin(ph + k * 1.3)
            drop(f'd{k}', x, z, 0.055 * (1 - u * 0.6), math.pi, WATER[k % 2], alpha=1.0 if u < 0.7 else 0.6, stretch=1.3, y=0.05)
    elif el == 'earth':   # 굴러가는 돌덩이 + 흙먼지 꼬리
        rock('head', hx, 0, 0.17, ph, EARTH[1], seed=3)
        rock('head2', hx + 0.04, 0.0, 0.11, ph + 1, EARTH[0], y=-0.06, seed=5)
        for k in range(4):
            u = (k + (i % 3) / 3) / 4
            puff(f'du{k}', hx - 0.28 - u * 0.65, -0.04 + 0.03 * math.sin(ph + k), 0.07 + 0.05 * u, DUST[min(2, k)], rnd, alpha=0.95 - 0.2 * k, lumps=2, y=0.08)
        for k in range(3):
            rock(f'c{k}', hx - 0.3 - rnd.uniform(0, 0.5), rnd.uniform(-0.12, 0.12), 0.035, k + ph, EARTH[2], seed=k + 9)
    elif el == 'wind':   # 바람 화살 — 셀 화살대 + 촉 + 감는 바람 띠
        L = 0.9
        o = C.mesh_obj('shaft', C.box(Vector((hx - L / 2 - 0.06, 0, 0)), (L, 0.03, 0.03)), pmat('#d8b88a'), smooth=False, outline=OUTL * 0.8)
        shard('tip', hx + 0.02, 0, 0.13, 0.06, 0.0, '#e6ecf5')
        for s2 in (1, -1):
            leaf(f'fl{s2}', hx - L + 0.02, s2 * 0.05, 0.07, math.pi + s2 * 0.45, 1.0)
        for j in range(3):
            swirl(f'sw{j}', hx - 0.25 - j * 0.22, 0, 0.07, 0.12, ph + j * 2.1, 3.6, 0.025, WIND[1] if j % 2 else WIND[2], 0.9 - 0.2 * j, y=-0.02)
    elif el == 'blade':   # 날아가는 검기 — 겹 초승달
        cx = hx - 0.3
        for j, (dr, al) in enumerate(((0.0, 1.0), (-0.1, 0.45), (-0.2, 0.22))):
            blade_arc(f'g{j}', -1.15, 1.15, 0.3 + dr, 0.12 * al + 0.02, F.emit_mat(f'pg{j}', '#ffc93d', 3.6, al), 0.02 + j * 0.01, fade_tail=False, sym=True) if j else None
        o1 = blade_arc('bi', -1.2, 1.2, 0.3, 0.16 + 0.03, F.ink_mat(), 0.012, fade_tail=False, sym=True)
        o2 = blade_arc('bg', -1.15, 1.15, 0.3, 0.16, F.emit_mat('bg', '#ffc93d', 3.8, 1.0), 0.006, fade_tail=False, sym=True)
        o3 = blade_arc('bc', -1.05, 1.05, 0.33, 0.06, F.emit_mat('bc', '#ffffff', 6.5, 1.0), 0.0, fade_tail=False, sym=True)
        for o in [ob for ob in bpy.context.scene.objects if ob.type == 'MESH']:
            o.location.x += cx
        for k in range(3):
            ember(f'sp{k}', hx - 0.5 - rnd.uniform(0, 0.3), (k - 1) * 0.12, 0.12, math.pi, '#fff1b0', 0.8)
    else:   # light — 빛 구슬(별 심) + 반짝이 꼬리
        F.blob('headi', hx, 0, 0.16 + 0.025, F.ink_mat(), y=0.012, seg=28)
        F.blob('head', hx, 0, 0.16, F.emit_mat('hd', LIGHT[2], 1.8, 1.0), y=0.006, seg=28)
        F.blob('headc', hx + 0.03, 0.03, 0.08, F.emit_mat('hc', LIGHT[1], 3.0, 1.0), y=0.0, seg=20)
        sparkle('hs', hx, 0, 0.24, LIGHT[1], rot=ph * 0.25, y=-0.01)
        for k in range(6):
            u = (k + (i % 2) * 0.5) / 6
            sparkle(f'tl{k}', hx - 0.25 - u * 0.75, 0.08 * math.sin(ph + k * 1.7), 0.07 * (1 - u * 0.6), LIGHT[2] if k % 2 else LIGHT[1], rot=k, fade=1.0 - 0.5 * u, y=0.02)


# 파편(debris-rock) — 셀 돌 조각이 포물선으로
def build_debris(_, i):
    t = _t(i)
    rnd = random.Random(4242)
    for k in range(7):
        vx = rnd.uniform(0.15, 0.85) * (1 if k % 4 else -0.6)
        vz = rnd.uniform(0.55, 1.05)
        x = vx * t * 0.9
        z = vz * t * 0.75 - 1.35 * t * t - 0.1
        if t < 0.98:
            rock(f'd{k}', x, z, rnd.uniform(0.06, 0.11), k + t * 6, rnd.choice(['#6b4f3a', '#8a6a4f', '#5b5e66', '#7b7f88']), seed=k, alpha=1.0 if t < 0.8 else 0.6)
    if i <= 2:
        puff('du', 0, -0.1 + 0.05 * t, 0.12 + 0.1 * t, DUST[i], rnd, alpha=1.0 if i < 2 else 0.6, lumps=3, y=0.08)


def _dispatch(name):
    kind, key = name.split('-', 1)
    return {'burst': build_burst, 'hit': build_hit, 'impact': build_impact, 'proj': build_proj, 'slash': build_slash, 'debris': build_debris}[kind], key


ALL = ([f'burst-{e}' for e in ('fire', 'water', 'earth', 'wind', 'blade', 'light')] + [f'hit-{e}' for e in ('fire', 'water', 'earth', 'wind', 'blade', 'light')] +
       [f'impact-{e}' for e in ('blade', 'fire', 'wind', 'earth', 'light', 'crit', 'warcry', 'water', 'ice', 'bolt', 'poison', 'shadow')] +
       [f'proj-{e}' for e in ('fire', 'water', 'earth', 'wind', 'blade', 'light')] + [f'slash-{k}' for k in ('default', 'crimson', 'glacier', 'solar', 'season')] + ['debris-rock'])
BUILDERS = {n: _dispatch(n) for n in ALL}


def render(name):
    fn, key = BUILDERS[name]
    out = os.path.join(F.ROOT, 'art-gen', 'out', os.environ.get('FX_OUT', 'b3d-fx'), name)
    os.makedirs(out, exist_ok=True)
    for i in range(N):
        F.clear_objs()
        fn(key, i)
        if TOON.enabled():
            TOON.apply(bpy.context.scene)
        bpy.context.scene.render.filepath = os.path.join(out, f'f{i}.png')
        bpy.ops.render.render(write_still=True)
    print('DONE', name)


if __name__ == '__main__':
    F.setup_scene(samples=int(os.environ.get('FX_SAMPLES', '16')))
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for nm in argv or list(BUILDERS):
        render(nm)
