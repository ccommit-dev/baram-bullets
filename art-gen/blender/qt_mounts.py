"""Quaternius 'Ultimate Animated Animals'(CC0) → 탈것 넷 애니메이션 2판 칸 (2026-11-30, 사용자 추천 3번 "탈것도 몬스터 · 펫과 같은 결로" →
"순서대로 수정 시작"). 몬스터 · 펫이 Quaternius 묶음(qt_monsters.py)으로 바뀌어 직접 만든 탈것(lib/mount.py)만 결이 달랐다.
  blender -b -P art-gen/blender/qt_mounts.py -- [all | mount-<id> …]     (ART_STYLE=toon 셀 · pixel 도트)
  QT_PREVIEW=1 … -- all   → art-gen/out/qt-preview/mount-*.png (앞쪽 · 안장 자리 확인용)
입력: art-gen/out/quaternius/animals/glTF/*.gltf (저장소 밖)
출력: art-gen/out/b3d2[-px]/mount-<id>/ — render_anim2 의 탈것 갈래와 같은 형식(동작 4: 대기 4 · 걷기 6 · 공격 6 · 방어 4, 칸마다 parts.saddle).
지킬 것(메모 mount-ride-seated): 안장 윗면 높이 = ride_seat.SADDLE_POINT z(0.56) + 종 LIFT → 조립이 MOUNT_SEAT · MOUNT_RIDE 를 쓰고
게임이 주인공을 그 자리에 앉힌다. 넷을 함께 조립한다(assemble-anim2 mount-boar mount-deer mount-wolf mount-drake).
안장 = 몸통 가운데 칸(길이 축 40~60%)의 등 꼭대기 — 가장 가까운 척추 뼈에 붙여 걸음 · 출렁임을 따라간다."""
import bpy
import sys
import os
import json
import math
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import bcommon as C
from lib import toon as TOON
import render_roster as RR
import anim2 as A2
import ride_seat as RS

PIXEL = os.environ.get('ART_STYLE', '') == 'pixel'
if PIXEL:
    RR.RES = int(os.environ.get('PIXEL_RES', '89'))
SRC = os.path.join(RR.ROOT, 'art-gen', 'out', 'quaternius', 'animals', 'glTF')
OUT = os.environ.get('B3D2_OUT') or os.path.join(RR.ROOT, 'art-gen', 'out', 'b3d2-px' if PIXEL else 'b3d2')
LAYOUT = json.load(open(os.path.join(RR.ROOT, 'art-gen', 'anim-layout.json'), encoding='utf-8'))['mount']['actions']
INK_W = 0.014
LIFT = {'mount-boar': -0.06, 'mount-deer': 0.08, 'mount-wolf': 0.0, 'mount-drake': 0.06}
# 탈것 id → (모델, 앞 방향 보정°, 동작 표). 멧돼지 · 비룡은 묶음에 없어 당나귀 · 백마로(mounts.ts 이름도 같이)
MODELS = {
    'mount-boar': ('Donkey', 0, dict(idle='Idle', walk='Walk', attack='Attack_Headbutt', guard='Idle_HitReact1')),
    'mount-deer': ('Deer', 0, dict(idle='Idle', walk='Gallop', attack='Attack_Headbutt', guard='Idle_HitReact1')),
    'mount-wolf': ('Wolf', 0, dict(idle='Idle', walk='Gallop', attack='Attack', guard='Idle_HitReact1')),
    'mount-drake': ('Horse_White', 0, dict(idle='Idle', walk='Gallop', attack='Attack_Kick', guard='Idle_HitReact1')),
}
YAW_FIX = float(os.environ.get('QT_MOUNT_YAW', '0'))
VAL, SAT = 1.35, 1.12


def brighten(objs):
    seen = set()
    for o in objs:
        for slot in getattr(o, 'material_slots', []):
            m = slot.material
            if not m or not m.use_nodes or m.name in seen or m.name.startswith('ink'):
                continue
            seen.add(m.name)
            nt = m.node_tree
            b = next((n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'), None)
            if not b:
                continue
            bc = b.inputs['Base Color']
            if bc.is_linked:
                src = bc.links[0].from_socket
                hs = nt.nodes.new('ShaderNodeHueSaturation')
                hs.inputs['Saturation'].default_value, hs.inputs['Value'].default_value = SAT, VAL
                nt.links.new(src, hs.inputs['Color'])
                nt.links.new(hs.outputs['Color'], bc)
            else:
                r, g, bb, a = bc.default_value
                bc.default_value = (min(1, r * VAL), min(1, g * VAL), min(1, bb * VAL), a)


def act(name):
    for a in bpy.data.actions:
        if a.name == name or a.name.split('|')[-1] == name:
            return a
    raise KeyError(name)


def set_act(arm, a, frac):
    if not arm.animation_data:
        arm.animation_data_create()
    arm.animation_data.action = a
    if hasattr(arm.animation_data, 'action_slot') and getattr(a, 'slots', None):
        arm.animation_data.action_slot = a.slots[0]
    f0, f1 = a.frame_range
    bpy.context.scene.frame_set(int(round(f0 + (f1 - f0) * frac)))
    bpy.context.view_layer.update()


def verts_world(meshes):
    dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in meshes:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        pts += [ev.matrix_world @ v.co for v in me.vertices]
        ev.to_mesh_clear()
    return pts


def build(mid):
    mid_name = mid
    name, yfix, acts = MODELS[mid]
    cam = RR.setup()
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, name + '.gltf'))
    objs = [o for o in bpy.data.objects if o not in before]
    brighten(objs)
    arm = next(o for o in objs if o.type == 'ARMATURE')
    meshes = [o for o in objs if o.type == 'MESH']
    set_act(arm, act(acts['idle']), 0.0)
    norm = bpy.data.objects.new('norm', None)
    piv = bpy.data.objects.new('mount_pivot', None)
    for e in (norm, piv):
        bpy.context.scene.collection.objects.link(e)
    for o in objs:
        if o.parent is None:
            o.parent = norm
    bpy.context.view_layer.update()
    # 안장 = 앞 · 뒤 어깨 뼈의 가운데(길이 축) 등 꼭대기 — 몸통 상자 가운데는 목 · 머리 쪽으로 쏠려 목뼈에 붙었다(첫 시험)
    def bhead(n):
        return arm.matrix_world @ arm.pose.bones[n].head
    mid = (bhead('FrontShoulder.L') + bhead('BackShoulder.L')) / 2
    pts = verts_world(meshes)
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    long_axis = 'x' if (hi.x - lo.x) > (hi.y - lo.y) else 'y'
    L = getattr(hi, long_axis) - getattr(lo, long_axis)
    near = [p for p in pts if abs(getattr(p, long_axis) - getattr(mid, long_axis)) < 0.06 * L]
    back = max(p.z for p in near)
    seat_target = RS.SADDLE_POINT[2] + LIFT.get(mid_name, 0.0)
    s = seat_target / max(1e-6, back - lo.z)
    from mathutils import Euler as _E
    rz = math.radians(90 if long_axis == 'x' else 0) + math.radians(yfix)
    norm.scale = (s, s, s)
    norm.rotation_euler = (0, 0, rz)
    c = _E((0, 0, rz)).to_matrix() @ Vector((s * mid.x, s * mid.y, 0))
    norm.location = (-c.x, -c.y, -s * lo.z)   # 안장 밑 땅이 원점(주인공 자리 기준) — 돌린 뒤의 자리로 뺀다
    norm.parent = piv
    bpy.context.view_layer.update()
    pts = verts_world(meshes)
    near = [p for p in pts if abs(p.y) < 0.06 * L * s]
    top = max(p.z for p in near)
    seat_w = Vector((0.0, 0.0, top + 0.01))
    best = arm.pose.bones['Torso']
    seat = bpy.data.objects.new('saddle', None)
    up = bpy.data.objects.new('saddle_up', None)
    for e in (seat, up):
        bpy.context.scene.collection.objects.link(e)
        e.parent = arm
        e.parent_type = 'BONE'
        e.parent_bone = best.name
    seat.matrix_world = seat.matrix_world.Translation(seat_w) if False else __import__('mathutils').Matrix.Translation(seat_w)
    up.matrix_world = __import__('mathutils').Matrix.Translation(seat_w + Vector((0, 0, 0.2)))
    for o in meshes:
        if not o.modifiers.get('outline'):
            sc = o.matrix_world.to_scale()
            C.add_outline(o, INK_W / max(1e-6, (abs(sc.x) + abs(sc.y) + abs(sc.z)) / 3))
    print('seat', mid_name, name, 'bone', best.name, 'z', round(seat_w.z, 3), 'scale', round(s, 3), flush=True)
    return cam, arm, piv, seat, up, acts


def render(mid):
    cam, arm, piv, seat, up, acts = build(mid)
    scene = bpy.context.scene
    if PIXEL:
        scene.cycles.filter_width = 0.01
    if TOON.enabled():
        TOON.apply(scene)
    base_yaw = math.radians(-RS.MOUNT_YAW) + math.radians(YAW_FIX)
    piv.rotation_euler = (0, 0, base_yaw)
    outdir = os.path.join(OUT, mid)
    os.makedirs(outdir, exist_ok=True)
    meta = {'res': RR.RES, 'actions': {}, 'source': 'quaternius', 'model': MODELS[mid][0]}
    for action, spec in LAYOUT.items():
        a = act(acts[action])
        n = spec['frames']
        frames = []
        for i in range(n):
            frac = i / n if spec['loop'] else (0.1 + 0.8 * i / max(1, n - 1))
            set_act(arm, a, frac)
            scene.render.filepath = os.path.join(outdir, f'{action}_{i}.png')
            bpy.ops.render.render(write_still=True)
            pa = RR.px(scene, cam, seat.matrix_world.translation)
            pb = RR.px(scene, cam, up.matrix_world.translation)
            ang = math.degrees(math.atan2(pb[0] - pa[0], -(pb[1] - pa[1])))
            frames.append({'pivot': RR.px(scene, cam, piv.matrix_world.translation), 'tint': A2.tint_of(action, i), 'weaponBehind': False,
                           'parts': {'saddle': {'x': pa[0], 'y': pa[1], 'rot': ang}}})
        meta['actions'][action] = frames
    with open(os.path.join(outdir, 'meta.json'), 'w', encoding='utf-8') as f:
        json.dump(meta, f, indent=1)
    print('wrote', mid, flush=True)


def preview(mid):
    cam, arm, piv, seat, up, acts = build(mid)
    scene = bpy.context.scene
    scene.render.resolution_x = scene.render.resolution_y = 384
    if TOON.enabled():
        TOON.apply(scene)
    ball = bpy.data.objects.new('seat_mark', bpy.data.meshes.new('m'))
    piv.rotation_euler = (0, 0, math.radians(-RS.MOUNT_YAW) + math.radians(YAW_FIX))
    bpy.context.view_layer.update()
    od = os.path.join(RR.ROOT, 'art-gen', 'out', 'qt-preview')
    os.makedirs(od, exist_ok=True)
    scene.render.filepath = os.path.join(od, f'{mid}.png')
    bpy.ops.render.render(write_still=True)
    print('saddle_px', mid, RR.px(scene, cam, seat.matrix_world.translation), flush=True)


argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ids = list(MODELS) if 'all' in argv else [a for a in argv if a in MODELS]
for mid in ids:
    (preview if os.environ.get('QT_PREVIEW') == '1' else render)(mid)
print('DONE')
