"""비트 표지 2판 배경 · 이펙트 도구 (2026-12-02, 사용자 "배경과 이펙트 조금 더 퀄 좋게").
1판은 두 색 그라데이션 판 한 장 + 납작한 마름모 반짝이라 뒤가 비어 보였다. 2판은
  · 하늘: 세로 그라데이션 + 캐릭터 뒤 둥근 빛(발광 재질 — 셀 칠이 안 걸린다)
  · 실루엣 층: 먼 산 · 언덕 · 도시 · 나무 · 커튼 — 외곽선 없는 평면 색 여러 겹(멀수록 하늘색에 가깝게)으로 깊이
  · 부드러운 이펙트: UV 로 가장자리가 녹는 원 · 고리 · 빛줄기 · 꼬리 — 보케 · 별빛 · 무대 조명 · 속도선 · 충돌 불꽃
  · 빛 번짐: glow=True 재질만 남긴 두 번째 렌더(<id>-glow)를 조립이 흐려 더한다(scripts/assemble-beat-covers.mjs)
여기 재질은 Principled 가 없어 toon.apply 가 건드리지 않는다. 카메라 = beat_covers 의 ortho_camera((0, 0.78), 2.2, elev 6°)."""
import bpy
import bmesh
import math
from mathutils import Vector
from lib import bcommon as C

E = math.radians(6.0)
CZ, OS = 0.78, 2.2
_mats = {}


def reset():
    _mats.clear()
    _K[0] = 0


def sz(y, f):
    """깊이 y 에서 화면 높이 비율 f(0 아래 · 1 위)의 월드 z — 카메라가 6° 내려다봐 먼 판일수록 같은 z 가 위로 뜬다"""
    return CZ - y * math.tan(E) + (f - 0.5) * OS / math.cos(E)


def sx(f):
    return (f - 0.5) * OS


# ── 재질 ──
def _new(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    return mat, nt


def _math(nt, op, a, b=None, clamp=False):
    n = nt.nodes.new('ShaderNodeMath')
    n.operation = op
    n.use_clamp = clamp
    for i, v in enumerate((a, b)):
        if v is None:
            continue
        if isinstance(v, (int, float)):
            n.inputs[i].default_value = v
        else:
            nt.links.new(v, n.inputs[i])
    return n.outputs[0]


def flat(col, s=1.0, glow=False, top=None, mid=None):
    """빛을 받지 않는 평면 색 — top 이 있으면 UV v 따라 col → (mid) → top"""
    k = ('flat', col, s, glow, top, mid)
    if k in _mats:
        return _mats[k]
    mat, nt = _new('cbg_flat')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Strength'].default_value = s
    if top:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        sp = nt.nodes.new('ShaderNodeSeparateXYZ')
        rp = nt.nodes.new('ShaderNodeValToRGB')
        nt.links.new(tc.outputs['UV'], sp.inputs[0])
        nt.links.new(sp.outputs['Y'], rp.inputs['Fac'])
        els = rp.color_ramp.elements
        els[0].color = C.srgb(col)
        els[1].color = C.srgb(top)
        if mid:
            e = els.new(0.5)
            e.color = C.srgb(mid)
        nt.links.new(rp.outputs['Color'], em.inputs['Color'])
    else:
        em.inputs['Color'].default_value = C.srgb(col)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    mat['glow'] = glow
    _mats[k] = mat
    return mat


def soft(col, s=1.0, alpha=1.0, mode='disc', power=1.5, glow=False, width=0.18):
    """가장자리가 녹는 반투명 — UV 기준
    disc: 가운데 진하고 바깥 0 · ring: 반지름 0.78 근처만(거품 · 충격파) · beam: u 가운데 · v=0 에서 1 로 옅어짐(빛줄기)
    streak: v 가운데 · u=1 머리 → u=0 꼬리(속도선 · 별똥)"""
    k = ('soft', col, s, alpha, mode, power, glow, width)
    if k in _mats:
        return _mats[k]
    mat, nt = _new('cbg_soft')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sp = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sp.inputs[0])
    u, v = sp.outputs['X'], sp.outputs['Y']
    if mode in ('disc', 'ring'):
        du = _math(nt, 'SUBTRACT', u, 0.5)
        dv = _math(nt, 'SUBTRACT', v, 0.5)
        d = _math(nt, 'MULTIPLY', _math(nt, 'SQRT', _math(nt, 'ADD', _math(nt, 'MULTIPLY', du, du), _math(nt, 'MULTIPLY', dv, dv))), 2.0)
        if mode == 'disc':
            a = _math(nt, 'SUBTRACT', 1.0, d, clamp=True)
        else:
            a = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', d, 0.78)), width), clamp=True)
    elif mode == 'beam':
        across = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', _math(nt, 'MULTIPLY', u, 2.0), 1.0)), clamp=True)
        along = _math(nt, 'SUBTRACT', 1.0, v, clamp=True)
        a = _math(nt, 'MULTIPLY', across, _math(nt, 'POWER', along, 1.3))
    else:   # streak
        across = _math(nt, 'SUBTRACT', 1.0, _math(nt, 'ABSOLUTE', _math(nt, 'SUBTRACT', _math(nt, 'MULTIPLY', v, 2.0), 1.0)), clamp=True)
        a = _math(nt, 'MULTIPLY', across, _math(nt, 'POWER', u, 1.6))
    a = _math(nt, 'MULTIPLY', _math(nt, 'POWER', a, power), alpha, clamp=True)
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = C.srgb(col)
    em.inputs['Strength'].default_value = s
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mx = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(a, mx.inputs['Fac'])
    nt.links.new(tr.outputs[0], mx.inputs[1])
    nt.links.new(em.outputs[0], mx.inputs[2])
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(mx.outputs[0], out.inputs['Surface'])
    mat['glow'] = glow
    mat['soft'] = True
    _mats[k] = mat
    return mat


def sky_mat(bottom, top, mid=None, glow=None, at=(0.5, 0.52), r=0.5, gs=0.6):
    """하늘 판 — 세로 그라데이션 + 둥근 빛(at = UV, r = UV 반지름)"""
    mat, nt = _new('cbg_sky')
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sp = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['UV'], sp.inputs[0])
    rp = nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(sp.outputs['Y'], rp.inputs['Fac'])
    els = rp.color_ramp.elements
    els[0].position, els[0].color = 0.08, C.srgb(bottom)
    els[1].position, els[1].color = 0.92, C.srgb(top)
    if mid:
        e = els.new(0.5)
        e.color = C.srgb(mid)
    col = rp.outputs['Color']
    if glow:
        du = _math(nt, 'SUBTRACT', sp.outputs['X'], at[0])
        dv = _math(nt, 'SUBTRACT', sp.outputs['Y'], at[1])
        d = _math(nt, 'SQRT', _math(nt, 'ADD', _math(nt, 'MULTIPLY', du, du), _math(nt, 'MULTIPLY', dv, dv)))
        f = _math(nt, 'MULTIPLY', _math(nt, 'POWER', _math(nt, 'SUBTRACT', 1.0, _math(nt, 'DIVIDE', d, r), clamp=True), 2.0), gs)
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        mx.blend_type = 'SCREEN'
        nt.links.new(f, mx.inputs['Factor'])
        nt.links.new(col, mx.inputs['A'])
        mx.inputs['B'].default_value = C.srgb(glow)
        col = mx.outputs['Result']
    em = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(col, em.inputs['Color'])
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    mat['glow'] = False
    return mat


# ── 메시 ──
_K = [0]


def _nudge(verts, axis):
    """같은 깊이에 겹친 반투명 판은 Cycles 가 한쪽을 건너뛰어 네모 경계가 드러났다(성운 · 보케) — 판마다 깊이를 아주 조금씩 다르게"""
    _K[0] += 1
    d = (_K[0] % 60) * 4e-5
    return [tuple(v[i] + (d if i == axis else 0.0) for i in range(3)) for v in verts]


def uvmesh(name, verts, faces, uvs, mat, axis=1):
    verts = _nudge(verts, axis)
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in verts]
    uvl = bm.loops.layers.uv.new('UVMap')
    for f in faces:
        face = bm.faces.new([vs[i] for i in f])
        for loop, i in zip(face.loops, f):
            loop[uvl].uv = uvs[i]
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.data.materials.append(mat)
    return o


def quad(name, mat, c, w, h, ang=0.0):
    """세운 판(XZ, 카메라를 봄) — c 가운데, ang 은 화면 안 회전(도)"""
    x, y, z = c
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    pts = [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)]
    verts = [(x + px * ca - pz * sa, y, z + px * sa + pz * ca) for px, pz in pts]
    return uvmesh(name, verts, [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat)


def floor_quad(name, mat, c, w, d):
    """바닥에 눕힌 판(XY)"""
    x, y, z = c
    verts = [(x - w / 2, y - d / 2, z), (x + w / 2, y - d / 2, z), (x + w / 2, y + d / 2, z), (x - w / 2, y + d / 2, z)]
    return uvmesh(name, verts, [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat, axis=2)


def beam_mesh(name, mat, top, bottom, w_top, w_bot):
    """빛줄기 사다리꼴 — top(시작, 좁음) → bottom(끝, 넓음). v=0 이 시작"""
    t, b = Vector(top), Vector(bottom)
    d = (b - t)
    n = Vector((-d.z, 0, d.x)).normalized()
    verts = [t - n * w_top / 2, t + n * w_top / 2, b + n * w_bot / 2, b - n * w_bot / 2]
    return uvmesh(name, [tuple(v) for v in verts], [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)], mat)


def poly(name, pts, y, mat):
    """화면 쪽에서 본 채운 다각형(XZ) — UV v = 높이 비율(위아래 그라데이션용)"""
    z0 = min(p[1] for p in pts)
    z1 = max(p[1] for p in pts)
    verts = [(x, y, z) for x, z in pts]
    uvs = [((x + 2) / 4, (z - z0) / max(1e-6, z1 - z0)) for x, z in pts]
    return uvmesh(name, verts, [tuple(range(len(pts)))], uvs, mat)


# ── 층 ──
def sky(bottom, top, mid=None, glow=None, at=(0.5, 0.52), r=0.5, gs=0.6, y=3.4):
    s = OS * 1.35
    quad('sky', sky_mat(bottom, top, mid, glow, at, r, gs), (0, y, sz(y, 0.5)), s, s)


def hills(rng, y, f_base, amp, col, top=None, bumps=3, x=(-1.7, 1.7), phase=None):
    """둥근 언덕 줄 — 화면 높이 f_base 근처에서 amp 만큼 오르내림"""
    ph = rng.uniform(0, 6.28) if phase is None else phase
    pts = []
    n = 40
    for i in range(n + 1):
        t = i / n
        xx = x[0] + (x[1] - x[0]) * t
        f = f_base + amp * (0.6 * math.sin(t * bumps * math.pi + ph) + 0.4 * math.sin(t * bumps * 2.3 * math.pi + ph * 1.7))
        pts.append((xx, sz(y, f)))
    pts += [(x[1], sz(y, -0.3)), (x[0], sz(y, -0.3))]
    poly('hill', pts, y, flat(col, top=top) if top else flat(col))


def mountains(rng, y, f_base, h, col, n=6, top=None, snow=None):
    pts = [(-1.8, sz(y, -0.3))]
    xs = sorted(rng.uniform(-1.6, 1.6) for _ in range(n))
    peaks = []
    cur = -1.8
    for px in xs:
        pk = f_base + h * rng.uniform(0.45, 1.0)
        mid = (cur + px) / 2
        pts.append((mid, sz(y, f_base + h * rng.uniform(0.0, 0.25))))
        pts.append((px, sz(y, pk)))
        peaks.append((px, pk))
        cur = px
    pts.append((1.8, sz(y, f_base)))
    pts.append((1.8, sz(y, -0.3)))
    poly('mtn', pts, y, flat(col, top=top) if top else flat(col))
    if snow:
        for px, pk in peaks:
            if pk - f_base > h * 0.7:
                hgt = 0.05 * OS
                poly('snow', [(px - 0.07, sz(y - 0.01, pk) - hgt), (px, sz(y - 0.01, pk)), (px + 0.07, sz(y - 0.01, pk) - hgt),
                              (px + 0.02, sz(y - 0.01, pk) - hgt * 0.7), (px - 0.02, sz(y - 0.01, pk) - hgt * 0.8)], y - 0.01, flat(snow))


def skyline(rng, y, f_base, hmin, hmax, col, win=None, wp=0.35, w=(0.14, 0.3), top=None):
    """계단 꼴 도시 실루엣 하나 + 창 불빛(발광)"""
    pts = [(-1.8, sz(y, -0.3))]
    x = -1.8
    blds = []
    while x < 1.8:
        bw = rng.uniform(*w)
        hf = f_base + rng.uniform(hmin, hmax)
        pts += [(x, sz(y, hf)), (x + bw, sz(y, hf))]
        if rng.random() < 0.25:   # 첨탑
            pts[-1:-1] = [(x + bw * 0.45, sz(y, hf)), (x + bw * 0.5, sz(y, hf + 0.06)), (x + bw * 0.55, sz(y, hf))]
        blds.append((x, bw, hf))
        x += bw
    pts += [(x, sz(y, -0.3))]
    poly('city', pts, y, flat(col, top=top) if top else flat(col))
    if win:
        wm = flat(win, s=1.6, glow=True)
        for bx, bw, hf in blds:
            cols = max(1, int(bw / 0.06))
            fz = f_base - 0.05
            while fz < hf - 0.04:
                for c in range(cols):
                    if rng.random() < wp:
                        quad('win', wm, (bx + (c + 0.5) * bw / cols, y - 0.01, sz(y, fz + 0.02)), 0.022, 0.028)
                fz += 0.045


def trees(rng, y, f_base, col, top=None, n=5, xs=None, r=(0.16, 0.26), trunk='#8a5a4a'):
    """둥근 나무 덩이(벚나무 · 숲) — 원 여럿 겹친 실루엣"""
    m = flat(col, top=top) if top else flat(col)
    for i in range(n):
        x0 = xs[i] if xs else rng.uniform(-1.4, 1.4)
        rr = rng.uniform(*r)
        cz = sz(y, f_base) + rr
        for k in range(5):
            ox = rng.uniform(-rr, rr) * 0.8
            oz = rng.uniform(-rr, rr) * 0.5
            rk = rr * rng.uniform(0.55, 0.85)
            circle('tree', m, (x0 + ox, y, cz + oz), rk)
        quad('trunk', flat(trunk), (x0, y + 0.01, (sz(y, f_base) + cz) / 2 - 0.05), rr * 0.18, cz - sz(y, f_base) + 0.1)


def circle(name, mat, c, r, seg=28):
    x, y, z = c
    verts = [(x, y, z)] + [(x + r * math.cos(a), y, z + r * math.sin(a)) for a in (2 * math.pi * i / seg for i in range(seg))]
    uvs = [(0.5, 0.5)] + [(0.5 + 0.5 * math.cos(a), 0.5 + 0.5 * math.sin(a)) for a in (2 * math.pi * i / seg for i in range(seg))]
    faces = [(0, 1 + i, 1 + (i + 1) % seg) for i in range(seg)]
    return uvmesh(name, verts, faces, uvs, mat)


def curtain(side, col, dark, y=1.2, folds=5, width=0.55, trim=None):
    """무대 커튼 한 쪽 — 주름 = 밝고 어두운 띠, 안쪽 끝은 묶인 곡선"""
    sgn = -1 if side == 'L' else 1
    xo = sgn * 1.15
    zt, zb = sz(y, 1.08), sz(y, -0.08)
    for i in range(folds):
        t0, t1 = i / folds, (i + 1) / folds
        def xat(t, z):   # 안쪽으로 갈수록 가운데가 묶여 아래 · 위가 퍼짐
            pinch = 0.55 + 0.45 * ((z - zb) / (zt - zb) - 0.45) ** 2 * 3.0
            return xo - sgn * width * t * min(1.0, pinch)
        zs = [zb + (zt - zb) * k / 12 for k in range(13)]
        pts = [(xat(t0, z), z) for z in zs] + [(xat(t1, z), z) for z in reversed(zs)]
        poly('drape', pts, y - i * 0.002, flat(col if i % 2 == 0 else dark, top=None))
    if trim:
        zs = [zb + (zt - zb) * k / 12 for k in range(13)]
        pts = [(xat(1.0, z) - sgn * 0.0, z) for z in zs] + [(xat(1.0, z) + sgn * 0.025, z) for z in reversed(zs)]
        poly('drape_trim', pts, y - 0.02, flat(trim))


def valance(col, dark, trim, y=1.15, f=0.9, scallops=7):
    """무대 위 주름 휘장 — 아래가 물결"""
    zt = sz(y, 1.1)
    zb = sz(y, f)
    pts = [(-1.4, zt), (1.4, zt)]
    n = scallops * 8
    for i in range(n + 1):
        t = 1 - i / n
        xx = -1.4 + 2.8 * t
        pts.append((xx, zb - 0.06 * abs(math.sin(t * scallops * math.pi))))
    poly('valance', pts, y, flat(col, top=dark))
    pts2 = []
    for i in range(n + 1):
        t = i / n
        xx = -1.4 + 2.8 * t
        pts2.append((xx, zb - 0.06 * abs(math.sin(t * scallops * math.pi))))
    pts2 += [(xx, z - 0.025) for xx, z in reversed(pts2)]
    poly('valance_trim', pts2, y - 0.01, flat(trim))


# ── 이펙트 ──
def halo(c, r, col, s=1.0, alpha=0.5, power=2.0, glow=True):
    return quad('halo', soft(col, s, alpha, 'disc', power, glow), c, r * 2, r * 2)


def twinkle(c, size, col, s=2.2, glow=True, halo_a=0.45, ang=0.0):
    """네 갈래 별빛 — 오목한 별 + 둥근 번짐"""
    x, y, z = c
    pts = []
    for i in range(8):
        a = math.radians(ang) + i * math.pi / 4
        r = size if i % 2 == 0 else size * 0.16
        pts.append((x + r * math.cos(a), z + r * math.sin(a)))
    poly('twinkle', pts, y, flat(col, s=s, glow=glow))
    if halo_a > 0:
        halo((x, y + 0.01, z), size * 0.9, col, s=1.0, alpha=halo_a, power=2.2, glow=glow)


def starfield(rng, y, n, cols, f=(0.25, 1.0), r=(0.004, 0.011), s=2.5):
    for _ in range(n):
        rr = rng.uniform(*r)
        quad('dot', soft(rng.choice(cols), s, 1.0, 'disc', 0.8, True), (rng.uniform(-1.25, 1.25), y, sz(y, rng.uniform(*f))), rr * 2, rr * 2)


def bokeh(rng, y, n, cols, f=(0.1, 0.95), r=(0.04, 0.12), alpha=(0.25, 0.55), s=1.2, glow=True, x=(-1.2, 1.2)):
    for _ in range(n):
        rr = rng.uniform(*r)
        a = round(rng.uniform(*alpha), 2)
        quad('bokeh', soft(rng.choice(cols), s, a, 'disc', 0.35, glow), (rng.uniform(*x), y, sz(y, rng.uniform(*f))), rr * 2, rr * 2)


def nebula(rng, y, n, cols, f=(0.3, 1.0), r=(0.35, 0.8), alpha=(0.18, 0.35)):
    for _ in range(n):
        rr = rng.uniform(*r)
        quad('neb', soft(rng.choice(cols), 1.0, round(rng.uniform(*alpha), 2), 'disc', 1.6, False), (rng.uniform(-1.2, 1.2), y, sz(y, rng.uniform(*f))), rr * 2, rr * 1.4)


def streak(c, length, thick, col, ang=0.0, s=2.0, alpha=0.8, glow=True):
    """머리(오른쪽 끝 u=1)가 밝고 꼬리가 녹는 줄 — ang 은 머리가 향하는 쪽(도)"""
    x, y, z = c
    a = math.radians(ang)
    cx, cz = x - math.cos(a) * length / 2, z - math.sin(a) * length / 2
    return quad('streak', soft(col, s, alpha, 'streak', 1.0, glow), (cx, y, cz), length, thick, ang)


def shooting_star(c, length, col, ang=-25.0):
    streak(c, length, 0.018, col, ang, s=2.5, alpha=0.9)
    twinkle(c, 0.035, col, halo_a=0.6)


def beams(srcs, col, y=1.0, s=1.0, alpha=0.22, w=(0.06, 0.5), glow=True):
    """무대 빛줄기 — srcs = [(시작 x, 시작 f, 끝 x, 끝 f)] 화면 비율"""
    m = soft(col, s, alpha, 'beam', 1.2, glow)
    for x0, f0, x1, f1 in srcs:
        beam_mesh('beam', m, (sx(x0), y, sz(y, f0)), (sx(x1), y, sz(y, f1)), w[0], w[1])


def spot_pool(x, col, r=0.75, alpha=0.4, s=1.0, z=0.0, depth=0.42):
    floor_quad('pool', soft(col, s, alpha, 'disc', 1.4, True), (x, 0.1, z + 0.004), r * 2, depth * 2)


def contact_shadow(x, r=0.36, alpha=0.45, z=0.0):
    floor_quad('cshadow', soft('#000000', 1.0, alpha, 'disc', 1.2, False), (x, 0.02, z + 0.006), r * 2, r * 0.9)


def rim(r, col, z=0.0, y=0.15, s=2.0):
    """바닥 원판 가장자리 빛 고리(바닥에 눕힘)"""
    floor_quad('rim', soft(col, s, 0.9, 'ring', 1.0, True, width=0.06), (0, y, z + 0.003), r * 2 / 0.78, r * 2 / 0.78)


def clash(c, col, core='#ffffff', size=0.32, rays=10, rng=None, ring=True):
    """두 동료 사이 충돌 불꽃 — 가는 뾰족 빛 여럿 + 둥근 번짐 + 충격파 고리"""
    x, y, z = c
    for i in range(rays):
        a = (360.0 / rays) * i + (rng.uniform(-12, 12) if rng else 0)
        ln = size * (rng.uniform(0.6, 1.15) if rng else 1.0)
        ar = math.radians(a)
        streak((x + math.cos(ar) * ln * 0.55, y, z + math.sin(ar) * ln * 0.55), ln, 0.03, col, a, s=2.4, alpha=0.95)
    halo((x, y + 0.01, z), size * 0.75, col, s=1.6, alpha=0.75, power=1.6)
    twinkle((x, y - 0.01, z), size * 0.45, core, s=3.0, halo_a=0.0)
    if ring:
        quad('shock', soft(col, 1.8, 0.7, 'ring', 1.0, True, width=0.08), (x, y + 0.02, z), size * 1.9, size * 1.9)


def speed_lines(rng, y, n, col, f=(0.2, 0.9), x=(-1.2, 1.2), ln=(0.25, 0.6), ang=0.0, alpha=0.6):
    for _ in range(n):
        streak((rng.uniform(*x), y, sz(y, rng.uniform(*f))), rng.uniform(*ln), rng.uniform(0.008, 0.02), col, ang, s=1.8, alpha=alpha)


def bubbles(rng, y, n, col, f=(0.1, 0.95), r=(0.03, 0.09), x=(-1.15, 1.15)):
    m = soft(col, 1.6, 0.85, 'ring', 1.0, True, width=0.12)
    for _ in range(n):
        rr = rng.uniform(*r)
        cx, cz = rng.uniform(*x), sz(y, rng.uniform(*f))
        quad('bubble', m, (cx, y, cz), rr * 2, rr * 2)
        quad('bubble_hi', soft('#ffffff', 2.0, 0.9, 'disc', 1.0, True), (cx - rr * 0.35, y - 0.005, cz + rr * 0.35), rr * 0.5, rr * 0.5)


def arcs(rng, c, col, n=4, ln=0.45):
    """전기 아크 — 꺾인 가는 줄(발광)"""
    x, y, z = c
    m = flat(col, s=2.6, glow=True)
    for i in range(n):
        a = rng.uniform(0, 2 * math.pi)
        px, pz = x, z
        for k in range(5):
            a2 = a + rng.uniform(-0.6, 0.6)
            nx, nz = px + math.cos(a2) * ln / 5, pz + math.sin(a2) * ln / 5
            ang = math.degrees(math.atan2(nz - pz, nx - px))
            quad('arc', m, ((px + nx) / 2, y, (pz + nz) / 2), math.hypot(nx - px, nz - pz) + 0.006, 0.008, ang)
            px, pz = nx, nz


def glow_pass_materials():
    """빛 번짐용 두 번째 렌더 — glow 재질만 남기고 나머지는 검정(가림) · 반투명은 투명"""
    black, nt = _new('cbg_black')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs['Color'].default_value = (0, 0, 0, 1)
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(em.outputs[0], out.inputs['Surface'])
    clear, nt = _new('cbg_clear')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(tr.outputs[0], out.inputs['Surface'])
    for o in bpy.context.scene.objects:
        if o.type != 'MESH':
            continue
        for i, slot in enumerate(o.material_slots):
            m = slot.material
            if m is not None and m.get('glow'):
                continue
            slot.material = clear if (m is not None and m.get('soft')) else black
    w = bpy.context.scene.world
    if w and w.node_tree:
        bg = w.node_tree.nodes.get('Background')
        if bg:
            bg.inputs['Strength'].default_value = 0.0


def crescent(c, r, col, s=1.5, glow=True, off=(0.42, 0.2), r2=0.86, seg=96):
    """초승달 평면 — 바깥 원에서 비껴 놓은 안쪽 원을 뺀 모양(셀 달 + 어두운 덮개는 빛 번진 하늘 위에서 검은 원으로 보였다)"""
    x, y, z = c
    cx2, cz2, R2 = x + off[0] * r, z + off[1] * r, r * r2
    ts = [2 * math.pi * i / seg for i in range(seg)]
    outer = [(x + r * math.cos(t), z + r * math.sin(t)) for t in ts if math.hypot(x + r * math.cos(t) - cx2, z + r * math.sin(t) - cz2) > R2]
    inner = [(cx2 + R2 * math.cos(t), cz2 + R2 * math.sin(t)) for t in ts if math.hypot(cx2 + R2 * math.cos(t) - x, cz2 + R2 * math.sin(t) - z) < r]
    poly('crescent', outer + inner[::-1], y, flat(col, s=s, glow=glow))
