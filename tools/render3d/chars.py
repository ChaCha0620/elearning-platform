"""三個階段的人物；貓在 cat.py"""
from props import *
from props import _front
from cat import cat, cat_head, cat_peek, cat_sleep, pen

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
