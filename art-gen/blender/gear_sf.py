"""세트 장비 아이콘 5판 — 받은 고퀄 모델(Sketchfab CC BY)을 부위로 떼어 반실사 고해상도로 (2026-12-01, 사용자: "리소스 자체가 퀄이 높아져야해" → A 고해상도).
계열마다 다른 묶음 · 등급마다 조각이 늘고(실루엣이 커진다) 재질이 오른다(낡음 → 기본 → 전설 색).
  기사(검)  = Modular Medieval Armor(Jhon Panesso) — 투구 · 흉갑 · 견갑 · 건틀릿 · 다리
  용기사(창) = Fantasy scaled armor(nordwar) 비늘 투구 · 비늘 갑옷 · 팔토시 · 장화 + 신화 투구 Golden Dragon Barbute(Joan LP)
  숲 사수(활) = 4 Piece Leather Armor(DevonLux) 가죽 상의 · 털 어깨 망토 · 털 장화 + Leather Arm Guard(Multipainkiller Studio) + 두건(K3DDesign 로브 두건, 초록)
  현자(지팡이) = Wizard Robe and Hood(K3DDesign) 로브 · 두건 + Wizard's Hat(Incg5764) + Arcane bracer(Hobu) + 기사 천 장화(soidev Lowpoly PBR Knight Armour, 보라)
  ART_STYLE 없이 … blender -b -P art-gen/blender/gear_sf.py -- [set-<k>-<부위>[-2|-3] …] → art-gen/out/b3d-gear-sf
  조립: GEAR_SRC=art-gen/out/b3d-gear-sf GEAR_TIER_FIT=1 node scripts/assemble-gear.mjs set-"""
import bpy
import os
import sys
import math
import re
from mathutils import Vector, Matrix, Euler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import bcommon as C

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SF = os.path.join(ROOT, 'art-gen', 'out', 'sketchfab')
OUT = os.environ.get('GEAR_OUT') or os.path.join(ROOT, 'art-gen', 'out', 'b3d-gear-sf')
V = Vector

MOD = 'g-modular-armor.glb'
SCL = 'g-scaled-armor.glb'
LEA = 'g-leather-4pc.glb'
ARM = 'g-leather-armguard.glb'
ROB = 'g-wizard-robe.glb'
HAT = 'g-wizard-hat.glb'
BRC = 'g-arcane-bracer.glb'
KN3 = 'g-knight-3.glb'
DRG = 'g-dragon-barbute.glb'
ROBE = ['Woman_Fantasy_Cape.001_white robe.001_0', 'Woman_Fantasy_Cape.001_white robe.001_0.001', 'Woman_Fantasy_Cape.001_white robe.001_0.002']
HOOD = ['Various_Cap.001_whitehood.001_0']

# 조각 = (glb, 메시 이름들, 자르기, 돌리기) — 자르기: None | ('box', xmin, xmax, zmin, zmax)(정규화 전 세계 좌표, 상대값이면 'rbox' 0~1) · 돌리기: None | 'up'(손끝 위) | 'flip'(위아래) | 'yup'(옆으로 누운 것을 세움)
def P(glb, names, cut=None, rot=None):
    return (glb, names, cut, rot)


ALL = None
PIECES = {
    # 기사 — 등급이 오를수록 조각이 붙는다(흉갑 → + 견갑 → + 팔)
    ('sword', 'helmet'): {1: [P(MOD, ['Helmet_01 - Helmet_A_0'])], 2: [P(MOD, ['Helmet_01 - Helmet_A_0'])], 3: [P(MOD, ['Helmet_01 - Helmet_A_0']), P(MOD, ['Shoulders_02 - Shoulders_A_0'], ('rbox', 0, 1, 0.55, 1.0))]},
    ('sword', 'armor'): {1: [P(MOD, ['Breastplate_08 - Breastplate_A_0'])], 2: [P(MOD, ['Breastplate_08 - Breastplate_A_0', 'Shoulders_02 - Shoulders_A_0'])], 3: [P(MOD, ['Breastplate_08 - Breastplate_A_0', 'Shoulders_02 - Shoulders_A_0', 'Arms_03 - Arms_A_0'])]},
    ('sword', 'shoulder'): {1: [P(MOD, ['Shoulders_02 - Shoulders_A_0'])], 2: [P(MOD, ['Shoulders_02 - Shoulders_A_0'])], 3: [P(MOD, ['Shoulders_02 - Shoulders_A_0', 'Arms_03 - Arms_A_0'], ('rbox', 0, 1, 0.35, 1.0))]},
    ('sword', 'gloves'): {1: [P(MOD, ['Gloves_07 - Gloves_A_0'], ('rbox', 0, 0.45, 0, 1), 'up')], 2: [P(MOD, ['Gloves_07 - Gloves_A_0'], ('rbox', 0, 0.45, 0, 1), 'up')], 3: [P(MOD, ['Gloves_07 - Gloves_A_0', 'Arms_03 - Arms_A_0'], ('rbox', 0, 0.3, 0, 1), 'up')]},
    ('sword', 'boots'): {1: [P(MOD, ['Legs_09 - Legs_A_0'], ('rbox', 0, 0.5, 0, 0.36))], 2: [P(MOD, ['Legs_09 - Legs_A_0'], ('rbox', 0, 0.5, 0, 0.5))], 3: [P(MOD, ['Legs_09 - Legs_A_0'], ('rbox', 0, 0.5, 0, 0.66))]},
    # 용기사 — 비늘 + 신화 금빛 용 투구
    ('spear', 'helmet'): {1: [P(SCL, ['defaultMaterial'])], 2: [P(SCL, ['defaultMaterial'])], 3: [P(DRG, ALL)]},
    ('spear', 'armor'): {1: [P(SCL, ['defaultMaterial.001'], ('rbox', 0, 1, 0.45, 1.0))], 2: [P(SCL, ['defaultMaterial.001'], ('rbox', 0, 1, 0.3, 1.0))], 3: [P(SCL, ['defaultMaterial.001'], ('rbox', 0, 1, 0.12, 1.0))]},
    ('spear', 'shoulder'): {1: [P(SCL, ['defaultMaterial.001'], ('rbox', 0, 1, 0.82, 1.0))], 2: [P(SCL, ['defaultMaterial.001'], ('rbox', 0, 1, 0.75, 1.0))], 3: [P(SCL, ['defaultMaterial.001'], ('rbox', 0, 1, 0.7, 1.0)), P(SCL, ['defaultMaterial'], ('rbox', 0, 1, 0.0, 0.45))]},
    ('spear', 'gloves'): {1: [P(SCL, ['defaultMaterial.002'], ('rbox', 0, 0.5, 0.62, 1.0), 'flip')], 2: [P(SCL, ['defaultMaterial.002'], ('rbox', 0, 0.5, 0.62, 1.0), 'flip')], 3: [P(SCL, ['defaultMaterial.002'], ('rbox', 0, 0.5, 0.55, 1.0), 'flip')]},
    ('spear', 'boots'): {1: [P(SCL, ['defaultMaterial.002'], ('rbox', 0, 0.5, 0, 0.3))], 2: [P(SCL, ['defaultMaterial.002'], ('rbox', 0, 0.5, 0, 0.42))], 3: [P(SCL, ['defaultMaterial.002'], ('rbox', 0, 1.0, 0, 0.42))]},
    # 숲 사수 — 가죽 + 털 + 두건
    ('bow', 'helmet'): {1: [P(ROB, HOOD)], 2: [P(ROB, HOOD)], 3: [P(ROB, HOOD)]},
    ('bow', 'armor'): {1: [P(LEA, ['Object_348'], None, 'xup')], 2: [P(LEA, ['Object_348'], None, 'xup')], 3: [P(LEA, ['Object_348'], None, 'xup')]},
    ('bow', 'shoulder'): {1: [P(LEA, ['Object_348'], ('rbox', 0, 1, 0.74, 1.0), 'xup')], 2: [P(LEA, ['Object_348'], ('rbox', 0, 1, 0.66, 1.0), 'xup')], 3: [P(LEA, ['Object_348'], ('rbox', 0, 1, 0.56, 1.0), 'xup')]},   # 가죽 상의 어깨 쪽(Object_1394 는 세워 보니 바지였다)
    ('bow', 'gloves'): {1: [P(ARM, ['defaultMaterial'], None, 'yup')], 2: [P(ARM, ['defaultMaterial'], None, 'yup')], 3: [P(ARM, ['defaultMaterial'], None, 'yup')]},
    ('bow', 'boots'): {1: [P(LEA, ['Object_696'], ('rbox', 0, 0.5, 0, 1), 'xup')], 2: [P(LEA, ['Object_696'], ('rbox', 0, 0.5, 0, 1), 'xup')], 3: [P(LEA, ['Object_696'], None, 'xup')]},
    # 현자 — 로브 · 모자 · 마법 팔찌
    ('staff', 'helmet'): {1: [P(HAT, ALL)], 2: [P(HAT, ALL)], 3: [P(HAT, ALL)]},
    ('staff', 'armor'): {1: [P(ROB, ROBE[:1] + HOOD)], 2: [P(ROB, ROBE + HOOD)], 3: [P(ROB, ROBE + HOOD)]},
    ('staff', 'shoulder'): {1: [P(ROB, ROBE, ('rbox', 0, 1, 0.7, 1.0))], 2: [P(ROB, ROBE, ('rbox', 0, 1, 0.62, 1.0))], 3: [P(ROB, ROBE, ('rbox', 0, 1, 0.55, 1.0))]},   # 두건을 붙이면 누운 형체로 읽혔다
    ('staff', 'gloves'): {1: [P(BRC, ['Object_10', 'Object_12'])], 2: [P(BRC, ['Object_10', 'Object_12'])], 3: [P(BRC, ['Object_10', 'Object_12'])]},
    ('staff', 'boots'): {1: [P(KN3, ['Soi_SimpleArmor.002_Armour_Cloth_Clean_0'], ('rbox', 0, 0.5, 0, 0.2))], 2: [P(KN3, ['Soi_SimpleArmor.002_Armour_Cloth_Clean_0'], ('rbox', 0, 0.5, 0, 0.26))], 3: [P(KN3, ['Soi_SimpleArmor.002_Armour_Cloth_Clean_0'], ('rbox', 0, 1.0, 0, 0.26))]},
}
# 계열 색(천 · 쇠에 입힌다) — 등급별 세기. None 이면 원래 색
FAMILY_TINT = {
    'sword': None,
    'spear': ('#8fb8ff', 0.35, 1.0),
    'bow': ('#2f8a3e', 0.85, 0.62),   # (색, 세기, 밝기) — 흰 두건이 연두로 떴다     # 흰 두건 · 천을 숲 초록으로
    'staff': ('#7a4ad8', 0.85, 0.7),   # 흰 · 파란 로브를 보랏빛으로
}
FORCE = {'staff': ('Object_12', 'Soi_SimpleArmor.002_Armour_Cloth_Clean_0')}   # 채도 있는 칸까지 계열색으로(현자 장갑 노란 손 · 갈색 장화)
TIER_LOOK = {1: dict(sat=0.78, val=0.86), 2: dict(sat=1.08, val=1.02), 3: dict(sat=1.3, val=1.12)}
GOLD3 = {'sword': True, 'spear': True, 'bow': True, 'staff': True}   # 신화 — 금빛 칸을 더 밝게


def _import(glb):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SF, glb))
    return [o for o in bpy.data.objects if o not in before]


def _bake_eval(o):
    """골격 변형(쉬는 자세)까지 반영한 메시로 굳히고 부모 · 골격을 뗀다"""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    mw = o.matrix_world.copy()
    for md in list(o.modifiers):
        o.modifiers.remove(md)
    o.parent = None
    o.data = me
    o.data.transform(mw)
    o.matrix_world = Matrix.Identity(4)


def _cut(objs, cut):
    ws = [v.co for o in objs for v in o.data.vertices]
    lo = V((min(w.x for w in ws), min(w.y for w in ws), min(w.z for w in ws)))
    hi = V((max(w.x for w in ws), max(w.y for w in ws), max(w.z for w in ws)))
    _, x0, x1, z0, z1 = cut
    X0, X1 = lo.x + (hi.x - lo.x) * x0, lo.x + (hi.x - lo.x) * x1
    Z0, Z1 = lo.z + (hi.z - lo.z) * z0, lo.z + (hi.z - lo.z) * z1
    import bmesh
    for o in objs:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        kill = [f for f in bm.faces if not all(X0 - 1e-4 <= v.co.x <= X1 + 1e-4 and Z0 - 1e-4 <= v.co.z <= Z1 + 1e-4 for v in f.verts)]
        bmesh.ops.delete(bm, geom=kill, context='FACES')
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
        bm.to_mesh(o.data)
        bm.free()


def _textures(objs):
    seen = []
    for o in objs:
        for mt in o.data.materials:
            if not mt or not mt.use_nodes:
                continue
            bsdf = next((n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if not bsdf:
                continue
            lk = bsdf.inputs['Base Color'].links
            node = lk[0].from_node if lk else None
            while node is not None and node.type != 'TEX_IMAGE':   # 색 보정 노드를 거슬러 올라간다
                ins = [i for i in node.inputs if i.links]
                node = ins[0].links[0].from_node if ins else None
            if node is not None and node.image:
                seen.append((mt, bsdf, node))
            else:
                seen.append((mt, bsdf, None))
    return seen


def _look(objs, k, t):
    """계열 색 · 등급 재질 — 텍스처를 복사해 칠한다(같은 그림을 쓰는 다른 렌더와 안 섞이게)"""
    import numpy as np
    tint = FAMILY_TINT.get(k)
    L = TIER_LOOK[t]
    done = {}
    for mt, bsdf, node in _textures(objs):
        if node is None:   # 텍스처 없는 재질 — 기본 색만
            c = list(bsdf.inputs['Base Color'].default_value)
            if tint:
                tc = [int(tint[0][i:i + 2], 16) / 255 for i in (1, 3, 5)]
                lum = sum(c[:3]) / 3
                c[:3] = [lum * tc[j] * tint[1] * 1.6 + c[j] * (1 - tint[1]) for j in range(3)]
            bsdf.inputs['Base Color'].default_value = c
            continue
        key = node.image.name
        if key not in done:
            img = node.image.copy()
            w, h = img.size
            a = np.array(img.pixels[:], dtype=np.float32).reshape(h, w, 4)
            rgb = a[..., :3]
            mx, mn = rgb.max(-1), rgb.min(-1)
            sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
            gold = (sat > 0.3) & (rgb[..., 0] > rgb[..., 2] * 1.3) & (rgb[..., 1] > rgb[..., 2])
            g = rgb.mean(-1, keepdims=True)
            if tint:   # 채도 낮은 칸(천 · 쇠 · 흰 천)에 계열 색을 밝기 그대로
                tc = np.array([int(tint[0][i:i + 2], 16) / 255 for i in (1, 3, 5)], dtype=np.float32)
                tc = tc / tc.max()
                neutral = (sat < 0.35) & ~gold
                kk = tint[1] * (0.7 if t == 1 else 1.0)
                vv = tint[2] if len(tint) > 2 else 1.0
                force = FORCE.get(k) and any(o.name in FORCE[k] for o in objs if mt.name in [m.name for m in o.data.materials if m])
                sel = (np.ones_like(neutral) if force else neutral)
                rgb[sel] = rgb[sel] * (1 - kk) + (g[sel] * 1.15 * vv) * tc[None, :] * kk
            g = rgb.mean(-1, keepdims=True)
            rgb[:] = np.clip((g + (rgb - g) * L['sat']) * L['val'], 0, 1)
            if t == 3 and GOLD3.get(k):
                rgb[gold] = np.clip(rgb[gold] * 1.25 + 0.05, 0, 1)
            a[..., :3] = rgb
            img.pixels.foreach_set(a.ravel())
            img.pack()
            done[key] = img
        node.image = done[key]
        # 신화는 거칠기를 낮춰 광택 — 등급이 금속의 반짝임으로도 보이게
        if t == 3 and not bsdf.inputs['Roughness'].links:
            bsdf.inputs['Roughness'].default_value = max(0.15, bsdf.inputs['Roughness'].default_value * 0.6)


def build(k, slot, t):
    allp = []
    for glb, names, cut, rot in PIECES[(k, slot)][t]:
        new = _import(glb)
        for o in new:
            if o.type == 'ARMATURE':
                o.data.pose_position = 'REST'
        bpy.context.view_layer.update()
        keep = [o for o in new if o.type == 'MESH' and o.data.materials and len(o.data.vertices) > 50 and (names is None or o.name in names)]
        for o in keep:
            _bake_eval(o)
        for o in new:
            if o not in keep:
                bpy.data.objects.remove(o, do_unlink=True)
        if rot == 'xup':
            for o in keep:
                o.data.transform(Matrix.Rotation(math.radians(90), 4, 'X'))
        if cut:
            _cut(keep, cut)
        if rot and rot != 'xup':
            ws = [v.co for o in keep for v in o.data.vertices]
            c = sum(ws, V()) / max(1, len(ws))
            R = {'up': Matrix.Rotation(math.radians(90), 4, 'Y'), 'flip': Matrix.Rotation(math.radians(180), 4, 'Y'), 'yup': Matrix.Rotation(math.radians(90), 4, 'Y'), 'xup': Matrix.Rotation(math.radians(90), 4, 'X')}[rot]   # xup — Y 가 위인 모델(가죽 묶음)을 세운다
            M = Matrix.Translation(c) @ R @ Matrix.Translation(-c)
            for o in keep:
                o.data.transform(M)
        allp += keep
    _look(allp, k, t)
    ws = [v.co for o in allp for v in o.data.vertices]
    lo = V((min(w.x for w in ws), min(w.y for w in ws), min(w.z for w in ws)))
    hi = V((max(w.x for w in ws), max(w.y for w in ws), max(w.z for w in ws)))
    s = 1.25 / max(hi - lo)
    M = Matrix.Scale(s, 4) @ Matrix.Translation(-(lo + hi) / 2)
    for o in allp:
        o.data.transform(M)
        o.data.update()
    return allp


VIEW = {'helmet': (-28, 10), 'armor': (-22, 8), 'shoulder': (-12, 22), 'gloves': (-30, 8), 'boots': (-40, 8)}   # 견갑은 위에서 조금 더 — 어깨에 얹힌 판 · 천이 보이게


def render(name):
    mt = re.match(r'^set-([a-z]+)-([a-z]+)(?:-([23]))?$', name)
    k, slot, t = mt.group(1), mt.group(2), int(mt.group(3) or 1)
    C.reset()
    C.setup_render(res=(768, 768), samples=96)
    C.lights()
    build(k, slot, t)
    yaw, elev = VIEW[slot]
    C.ortho_camera((0.0, 0.0), 1.55, yaw_deg=yaw, elev_deg=elev)
    sc = bpy.context.scene
    sc.view_settings.view_transform = 'Standard'   # 원래 텍스처 색 그대로(필믹/AgX 는 흐리게 바랬다)
    sc.render.filepath = os.path.join(OUT, f'{name}.png')
    bpy.ops.render.render(write_still=True)
    print('wrote', name, flush=True)


if __name__ == '__main__':
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    names = argv or [f'set-{k}-{s}{t}' for k in ('sword', 'spear', 'bow', 'staff') for s in ('helmet', 'armor', 'shoulder', 'gloves', 'boots') for t in ('', '-2', '-3')]
    os.makedirs(OUT, exist_ok=True)
    for n in names:
        try:
            render(n)
        except Exception as e:   # 한 장이 깨져도 나머지는 — 실패는 로그로
            import traceback
            traceback.print_exc()
            print('FAILED', n, e, flush=True)
    print('DONE')
