"""角色：Logo 的白貓（頭上黑花紋、握著筆）與三個階段的人物"""
from props import *
from props import _front

SKIN, HAND = '#FFD0A0', '#FFC48E'

def blob(parts, mat, voxel=.035, it=10, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    """把幾個橢球融合成一個圓潤的形狀。parts: (x,y,z, sx,sy,sz[, rx,ry,rz])"""
    bm = bmesh.new()
    for p in parts:
        x, y, z, sx, sy, sz = p[:6]; r = p[6:] or (0, 0, 0)
        m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rad(r[2]), 4, 'Z') @ Matrix.Rotation(rad(r[1]), 4, 'Y') @ Matrix.Rotation(rad(r[0]), 4, 'X') @ Matrix.Diagonal((sx, sy, sz, 1))
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=20, radius=1, matrix=m)
    o = _o(bm, mat, loc, rot, s)
    a = o.modifiers.new('r', 'REMESH'); a.mode, a.voxel_size, a.use_smooth_shade = 'VOXEL', voxel, True
    b = o.modifiers.new('s', 'SMOOTH'); b.factor, b.iterations = .5, it
    return o

def _o(bm, mat, loc, rot, s):
    from lib import _obj, _mesh
    return _obj(_mesh(bm), mat, loc, rot, s)

def patched(base, patch, spots, soft=.03, kind='clay'):
    """白底加上黑花紋：spots 是物件座標裡的橢球 (x,y,z,rx,ry,rz)"""
    m = M(base, kind).copy(); m.name = 'patched'
    t = m.node_tree; N, L = t.nodes, t.links
    b = N['Principled BSDF']; c = N.new('ShaderNodeTexCoord'); prev = None
    for x, y, z, rx, ry, rz in spots:
        a = N.new('ShaderNodeVectorMath'); a.operation = 'SUBTRACT'; L.new(c.outputs['Object'], a.inputs[0]); a.inputs[1].default_value = (x, y, z)
        d = N.new('ShaderNodeVectorMath'); d.operation = 'DIVIDE'; L.new(a.outputs[0], d.inputs[0]); d.inputs[1].default_value = (rx, ry, rz)
        q = N.new('ShaderNodeVectorMath'); q.operation = 'LENGTH'; L.new(d.outputs[0], q.inputs[0])
        r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = 1 - soft, 1 + soft, 1, 0
        L.new(q.outputs['Value'], r.inputs[0])
        if prev is None: prev = r.outputs[0]
        else:
            mx = N.new('ShaderNodeMath'); mx.operation = 'MAXIMUM'; L.new(prev, mx.inputs[0]); L.new(r.outputs[0], mx.inputs[1]); prev = mx.outputs[0]
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    L.new(prev, mix.inputs['Factor']); mix.inputs[6].default_value = lin(base); mix.inputs[7].default_value = lin(patch)
    L.new(mix.outputs[2], b.inputs['Base Color'])
    return m

CAT_W, CAT_K = '#FFFFFF', '#1B2233'

def cat_head(eyes='open', loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    """臉朝 -Y；頭的半徑約 1"""
    with at(loc, rot, s):
        parts = [(0, 0, 0, 1.06, .9, .88), (0, -.52, -.24, .5, .44, .34), (-.36, -.42, -.3, .42, .42, .32), (.36, -.42, -.3, .42, .42, .32),
                 (-.62, .02, .72, .3, .2, .5, 0, -24, 0), (.62, .02, .72, .3, .2, .5, 0, 24, 0), (-.78, .02, 1.05, .1, .1, .22, 0, -24, 0), (.78, .02, 1.05, .1, .1, .22, 0, 24, 0)]
        blob(parts, patched(CAT_W, CAT_K, [(.7, .1, .95, .66, .84, .72), (.05, .3, .92, .62, .84, .4), (.3, .8, .3, .8, .6, .7)]), voxel=.032, it=9)
        for sx in (-1, 1):   # 耳朵內側
            blob([(sx * .66, -.13, .78, .15, .1, .28, 0, sx * 24, 0)], '#FFB9BE', voxel=.03, it=4)
            if eyes == 'open':
                sph(.125, (CAT_K, 'gloss'), (sx * .4, -.8, .05), s=(1, .55, 1.22))
                sph(.038, (W, 'glow'), (sx * .4 + .045, -.878, .11))
            else:            # 開心瞇眼／睡覺
                up = 1 if eyes == 'happy' else -1
                tube([(sx * .4 - .17, -.81, .03), (sx * .4 - .09, -.845, .03 + up * .09), (sx * .4, -.855, .03 + up * .125), (sx * .4 + .09, -.845, .03 + up * .09), (sx * .4 + .17, -.81, .03)], .036, CAT_K, smooth=True)
            sph(.16, '#FFC2C4', (sx * .68, -.66, -.2), s=(1, .3, .62), rot=(0, 0, sx * 38))
            for k in (-1, 1): tube([(sx * .62, -.72, -.22 + k * .06), (sx * 1.28, -.66, -.2 + k * .2)], .012, '#B9C2D0', caps=False)
        blob([(0, -.955, -.12, .095, .06, .065)], '#F27C86', voxel=.016, it=3)
        tube([(-.17, -.905, -.285), (-.09, -.955, -.325), (0, -.965, -.25), (.09, -.955, -.325), (.17, -.905, -.285)], .024, CAT_K, smooth=True)

def cat(pose='draw', loc=(0, 0, 0), rot=(0, 0, 0), s=1, collar='#3672B5', eyes=None):
    """坐著的貓；pose: draw 握筆畫線、sit 坐好、cheer 舉手、box 在紙箱裡"""
    with at(loc, rot, s):
        body = patched(CAT_W, CAT_K, [(.55, .75, .62, .62, .6, .55)])
        legs = [(-.36, -.62, .16, .24, .36, .17), (.36, -.62, .16, .24, .36, .17), (-.62, -.05, .34, .34, .52, .36), (.62, -.05, .34, .34, .52, .36)]
        blob([(0, 0, .74, .74, .66, .8), (0, -.06, 1.25, .54, .5, .5), *legs], body, voxel=.034, it=10)
        # 尾巴
        tube([(.42, .52, .3), (1.0, .75, .25), (1.42, .45, .55), (1.38, .2, 1.1), (1.62, .1, 1.42)], .15, CAT_W, smooth=True)
        sph(.185, CAT_K, (1.62, .1, 1.42)); tube([(1.42, .16, 1.2), (1.62, .1, 1.42)], .165, CAT_K)
        torus(.5, .085, (collar, 'gloss'), (0, -.08, 1.47), (8, 0, 0)); sph(.13, ('#FFC23D', 'gloss'), (0, -.62, 1.36))
        head = dict(draw=((.0, -.1, 2.12), (6, 7, -6)), sit=((0, -.1, 2.14), (0, 0, 0)), cheer=((0, -.1, 2.16), (-8, 0, 0)))[pose]
        cat_head(eyes or ('happy' if pose == 'cheer' else 'open'), head[0], head[1], .92)
        if pose == 'draw':
            with at((1.36, -1.06, .0), (14, -44, 0)): pencil(1.5, .16, collar)
            blob([(.44, -.42, 1.12, .2, .22, .2), (.62, -.66, .98, .19, .22, .18), (.74, -.88, .88, .22, .2, .2)], CAT_W, it=6)
            blob([(-.36, -.52, .95, .18, .18, .32), (-.38, -.64, .5, .165, .165, .34), (-.38, -.72, .18, .19, .24, .15)], CAT_W, it=6)
        elif pose == 'cheer':
            for sx in (-1, 1): blob([(sx * .52, -.3, 1.32, .2, .2, .2), (sx * .74, -.4, 1.58, .18, .18, .22), (sx * .9, -.46, 1.86, .2, .19, .22)], CAT_W, it=6)
        else:
            for sx in (-1, 1): blob([(sx * .25, -.52, .95, .18, .18, .34), (sx * .25, -.64, .5, .165, .165, .34), (sx * .25, -.72, .18, .19, .24, .15)], CAT_W, it=6)

def cat_sleep(loc=(0, 0, 0), rot=(0, 0, 0), s=1, collar='#3672B5'):
    """趴著睡"""
    with at(loc, rot, s):
        blob([(.35, 0, .52, 1.05, .72, .54), (.95, .02, .5, .62, .66, .52), (-.35, -.34, .16, .42, .2, .16), (-.3, .36, .16, .42, .2, .16)], patched(CAT_W, CAT_K, [(1.0, .3, .92, .62, .62, .42)]), it=10)
        tube([(1.35, -.1, .28), (1.55, -.62, .2), (1.1, -.92, .17), (.5, -.95, .17)], .15, CAT_W, smooth=True); tube([(.86, -.955, .17), (.5, -.95, .17)], .165, CAT_K)
        cat_head('sleep', (-.72, -.12, .78), (4, -8, -20), .84)

def cat_peek(loc=(0, 0, 0), rot=(0, 0, 0), s=1, eyes='open'):
    """只露出頭和兩隻手，放在箱子或桌緣上"""
    with at(loc, rot, s):
        cat_head(eyes, (0, 0, .78), (2, 0, 0), .92)
        for sx in (-1, 1): blob([(sx * .62, -.62, .04, .22, .26, .2)], CAT_W, it=5)

def human(top, hair, pants='#22304F', shoes=W, hands=((-1.25, -.25, 2.0), (1.25, -.25, 2.0)), elbows=((-.95, .0, 1.5), (.95, .0, 1.5)), mouth='smile', glasses=None, style='bob', eyes='open', loc=(0, 0, 0), rot=(0, 0, 0), s=1, head_rot=(0, 0, 0), light=None):
    with at(loc, rot, s):
        for sx in (-1, 1):
            capsule((sx * .24, .02, 1.05), (sx * .27, .0, .3), .215, pants)
            blob([(sx * .29, -.12, .15, .23, .37, .15), (sx * .29, .06, .22, .19, .2, .17)], shoes, it=5)
            plate(.42, .74, '#DDE5F1', (sx * .29, -.12, .045), (90, 0, 0), d=.09, r=.2)
        blob([(0, 0, 1.22, .55, .44, .42), (0, 0, 1.72, .52, .4, .48), (0, .02, 2.0, .36, .32, .24)], top, voxel=.036, it=8)
        torus(.3, .115, light or top, (0, .02, 2.16), (6, 0, 0), s=(1.08, 1, .9))                 # 帽 T 領口
        for sx in (-1, 1): tube([(sx * .13, -.42, 1.98), (sx * .15, -.47, 1.72)], .025, W)
        plate(.62, .3, light or top, (0, -.4, 1.18), (-6, 0, 0), d=.1, r=.12)                      # 口袋
        for i, sx in enumerate((-1, 1)):
            e, h = elbows[i], hands[i]
            tube([(sx * .43, .02, 1.93), tuple((a + b) / 2 + c for a, b, c in zip((sx * .43, .02, 1.93), e, (0, 0, .04))), e, tuple((a * .45 + b * .55) for a, b in zip(e, h)), h], .16, top, smooth=True)
            sph(.185, HAND, h); d = (Vector(h) - Vector(e)).normalized()
            torus(.15, .055, light or top, tuple(Vector(h) - d * .16), tuple(math.degrees(a) for a in d.to_track_quat('Z', 'Y').to_euler()))
        with at((0, 0, 2.86), head_rot):
            blob([(0, 0, 0, .74, .68, .72), (0, -.12, -.24, .56, .5, .42)], SKIN, voxel=.034, it=8)
            for sx in (-1, 1):
                sph(.15, SKIN, (sx * .73, .04, -.06), s=(.6, 1, 1))
                if eyes == 'open': sph(.078, (INK, 'gloss'), (sx * .25, -.655, .0), s=(1, .5, 1.25)); sph(.022, (W, 'glow'), (sx * .25 + .026, -.703, .038))
                else: tube([(sx * .25 - .1, -.66, -.02), (sx * .25, -.695, .06), (sx * .25 + .1, -.66, -.02)], .026, INK, smooth=True)
                sph(.11, '#FF9F8E', (sx * .42, -.585, -.17), s=(1, .3, .6), rot=(0, 0, sx * 30))
                tube([(sx * .25 - .09, -.655, .2), (sx * .25, -.67, .235), (sx * .25 + .09, -.65, .2)], .02, hair, smooth=True)
            sph(.06, HAND, (0, -.7, -.1))
            if mouth == 'smile': tube([(-.13, -.655, -.25), (0, -.675, -.32), (.13, -.655, -.25)], .024, '#8A3B3B', smooth=True)
            elif mouth == 'open': blob([(0, -.63, -.3, .13, .07, .1)], '#8A3B3B', voxel=.02, it=3)
            else: tube([(-.1, -.66, -.27), (-.03, -.675, -.25), (.05, -.67, -.29), (.12, -.655, -.27)], .024, '#8A3B3B', smooth=True)
            if glasses:
                for sx in (-1, 1): torus(.2, .03, glasses, (sx * .25, -.71, .0), (90, 0, 0)); tube([(sx * .45, -.68, .02), (sx * .74, .0, .02)], .026, glasses)
                tube([(-.06, -.735, .02), (.06, -.735, .02)], .026, glasses)
            H = {
                'bob': [(0, .1, .22, .82, .74, .62), (0, .3, -.1, .8, .56, .66), (-.6, .12, -.22, .24, .42, .46), (.6, .12, -.22, .24, .42, .46), (-.3, -.42, .5, .4, .3, .22, 0, 22, 0), (.34, -.4, .5, .36, .3, .2, 0, -26, 0)],
                'short': [(0, .12, .3, .8, .72, .54), (0, .32, .0, .72, .5, .5), (-.34, -.36, .56, .4, .32, .22, 0, 14, 0), (.26, -.4, .6, .46, .32, .22, 0, -14, 0), (.62, .0, .16, .16, .34, .3), (-.62, .0, .16, .16, .34, .3)],
                'bun': [(0, .12, .28, .8, .72, .54), (0, .3, .0, .74, .5, .5), (-.3, -.42, .5, .4, .28, .2, 0, 24, 0), (.36, -.4, .5, .34, .28, .2, 0, -28, 0), (0, .2, 1.0, .36, .36, .34), (0, .18, .76, .26, .26, .2)]}[style]
            blob(H, hair, voxel=.036, it=7)
