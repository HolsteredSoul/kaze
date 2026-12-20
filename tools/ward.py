"""Build KAZE's celestial ward from scratch in Blender 5.3.

From the repository root, put sharp on NODE_PATH and run
    blender -b --factory-startup -t 4 --python-exit-code 1 -P tools/ward.py
Append e.g. "-- 1 7 13 19" to render only those preview PNGs in work/ward.
"""
from math import cos, sin, radians, tau
from pathlib import Path
import subprocess
import sys

import bpy


ROOT = Path(__file__).resolve().parents[1]
WORK = ROOT / "work" / "ward"
BLEND = ROOT / "outputs" / "Celestial-Ward.blend"
FRAMES = 24
scene = bpy.context.scene


def configure():
    if not bpy.app.background or bpy.data.filepath or "--factory-startup" not in sys.argv:
        raise RuntimeError("Use a fresh background Blender with --factory-startup")
    WORK.mkdir(parents=True, exist_ok=True)
    for obj in list(scene.objects):
        bpy.data.objects.remove(obj, do_unlink=True)

    scene.name = "KAZE • Celestial Ward"
    scene.frame_start, scene.frame_end = 1, FRAMES
    scene.render.fps = FRAMES
    scene.render.engine = "CYCLES"
    scene.render.threads_mode = "FIXED"
    scene.render.threads = 4
    scene.cycles.device = "CPU"
    scene.cycles.samples = 8
    scene.cycles.max_bounces = 0
    scene.cycles.use_denoising = False
    scene.cycles.use_adaptive_sampling = False
    scene.render.film_transparent = True
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = scene.render.resolution_y = 512
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = "//../work/ward/ward-"
    scene.view_settings.view_transform = "Standard"
    scene.render.dither_intensity = 0.0
    camera = bpy.data.cameras.new("Orthographic sprite")
    camera.type = "ORTHO"
    camera.ortho_scale = 8.48
    scene.camera = add("Front", camera)
    scene.camera.location.z = 14
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
            area.spaces.active.overlay.show_overlays = False
            area.spaces.active.shading.color_type = "MATERIAL"


def add(name, data=None, parent=None):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.parent = parent
    if data is None:
        obj.empty_display_size = 0.4
    return obj


def color(hex_code):
    def linear(u):
        return u / 12.92 if u <= 0.04045 else ((u + 0.055) / 1.055) ** 2.4
    return tuple(linear(x / 255) for x in bytes.fromhex(hex_code)) + (1.0,)


def pigment(name, stops, direction=(-0.55, 0.68, 0.0), sweep=0.19, bias=0.5):
    """Paint studio reflections directly on each facet with a world-space ramp.

    Mixing position into the normal makes the bands of light cross flat surfaces
    too. A deterministic single ray per sample keeps tiny edges free of noise.
    """
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color(stops[len(stops) // 2][1])
    tree = mat.node_tree
    tree.nodes.clear()

    def node(kind, x):
        n = tree.nodes.new("ShaderNode" + kind)
        n.location = (x, 0)
        return n

    geo = node("NewGeometry", -1110)
    pos = node("VectorMath", -915)
    pos.operation = "SCALE"
    pos.inputs["Scale"].default_value = sweep
    tree.links.new(geo.outputs["Position"], pos.inputs[0])
    normal = node("VectorMath", -715)
    normal.operation = "ADD"
    tree.links.new(pos.outputs[0], normal.inputs[0])
    tree.links.new(geo.outputs["Normal"], normal.inputs[1])
    light = node("VectorMath", -515)
    light.operation = "DOT_PRODUCT"
    light.inputs[1].default_value = direction
    tree.links.new(normal.outputs[0], light.inputs[0])
    value = node("Math", -320)
    value.operation = "MULTIPLY_ADD"
    value.inputs[1].default_value = 0.5
    value.inputs[2].default_value = bias
    tree.links.new(light.outputs["Value"], value.inputs[0])
    ramp = node("ValToRGB", -118)
    ramp.width = 300
    tree.links.new(value.outputs[0], ramp.inputs["Fac"])
    entries = ramp.color_ramp.elements
    entries.remove(entries[-1])
    for i, (t, tint) in enumerate(stops):
        stop = entries.new(t) if i else entries[0]
        stop.position = t
        stop.color = color(tint)
    surface = node("Emission", 240)
    out = node("OutputMaterial", 450)
    tree.links.new(ramp.outputs[0], surface.inputs["Color"])
    tree.links.new(surface.outputs[0], out.inputs["Surface"])
    return mat


def palette():
    global ink, lacquer, bronze, gold, rim, light, ruby, fire, garnet
    ink = pigment("Ink • border", [(0, "120e20"), (1, "34161a")])
    lacquer = pigment("Lacquer • deep indigo", [
        (0, "111027"), (0.43, "1e1931"), (0.6, "0e2235"),
        (0.68, "314557"), (0.70, "142837"), (1, "192331")])
    bronze = pigment("Bronze • underside", [
        (0, "340c19"), (0.33, "742111"), (0.49, "a84710"),
        (0.55, "e67d17"), (0.61, "923009"), (0.83, "57221a"), (1, "f89b26")])
    gold = pigment("Leaf gold • facets", [
        (0, "f58814"), (0.12, "ffc42b"), (0.17, "ffec84"), (0.24, "ffc43a"),
        (0.4, "e2740b"), (0.43, "ffad10"), (0.59, "ffe160"), (0.72, "ffbc10"),
        (0.8, "ffe574"), (0.86, "fff9c0"), (1, "ffbd18")])
    rim = pigment("Burnished gold • bevel", [
        (0, "ffb223"), (0.12, "fff3a5"), (0.28, "d8600a"), (0.42, "ffc730"),
        (0.53, "ffe36f"), (0.6, "fffeda"), (0.7, "ffc348"), (0.9, "ffffeb"),
        (1, "fff3a0")], (-0.74, 0.4, 0.0))
    light = pigment("Sunlight", [(0, "ffc635"), (0.36, "ffffc4"), (1, "ffffff")])
    ruby = pigment("Vermilion • table", [
        (0, "ff8841"), (0.32, "ff3908"), (0.46, "ff2106"), (0.57, "d20312"),
        (0.77, "ff1c09"), (1, "ffa24c")], (-0.43, 0.91, 0), 1.0)
    fire = pigment("Vermilion • crown", [
        (0, "fff875"), (0.16, "ff8510"), (0.33, "ff2207"), (0.46, "b00017"),
        (0.55, "e10806"), (0.69, "ff5d40"), (0.79, "ffb884"),
        (0.83, "fff8be"), (1, "ff7961")], (-0.67, 0.65, 0), 0.4)
    garnet = pigment("Vermilion • girdle", [
        (0, "e31107"), (0.23, "8f0019"), (0.4, "c3000d"), (0.56, "66001c"),
        (0.73, "a90015"), (1, "fd2108")], (-0.67, 0.65, 0), 0.4)


def polar(radius, angle, height):
    return (radius * cos(angle), radius * sin(angle), height)


def mesh(name, parent, vertices, faces, colors):
    data = bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces)
    slots = list(dict.fromkeys(colors))
    for mat in slots:
        data.materials.append(mat)
    for face, mat in zip(data.polygons, colors, strict=True):
        face.material_index = slots.index(mat)
    data.update()
    return add(name, data, parent)


def sweep_mesh(name, parent, rows, materials, loop=False):
    """Loft a closed section, one material per longitudinal strip."""
    verts = [p for row in rows for p in row]
    n = len(materials)
    faces, colors = [], []
    for i in range(len(rows) if loop else len(rows) - 1):
        a, b = i * n, ((i + 1) * n) % len(verts)
        for j, mat in enumerate(materials):
            k = (j + 1) % n
            faces.append((a + j, a + k, b + k, b + j))
            colors.append(mat)
    if not loop:
        faces.extend([tuple(reversed(range(n))), tuple(range(len(verts) - n, len(verts)))])
        colors.extend([ink, ink])
    return mesh(name, parent, verts, faces, colors)


def hoop(name, parent, section, steps=128):
    rows = [[polar(r, tau * i / steps, z) for r, z, _ in section] for i in range(steps)]
    return sweep_mesh(name, parent, rows, [m for r, z, m in section], True)


def lozenge(name, parent, angle, r, z, length, width, depth, mats):
    u, v = cos(angle), sin(angle)
    verts = [(x*u - y*v, x*v + y*u, h) for x, y, h in [
        (r + length, 0, z), (r, width, z), (r - length, 0, z), (r, -width, z),
        (r, 0, z + depth)]]
    return mesh(name, parent, verts, [(i, (i + 1) % 4, 4) for i in range(4)], mats)


def solar_wheel(wheel):
    # Sections along a swept flame, from the buried root to the hooked tip.
    # (radius, sweep in degrees, angular half-width, spine height)
    flame = [(2.34, -7, 12, 0.06), (2.64, -6, 14, 0.1), (2.84, -6, 13, 0.15),
             (3.03, -5, 11.5, 0.22), (3.25, -2, 9.5, 0.25), (3.48, 2, 6.9, 0.21),
             (3.68, 7.5, 4.2, 0.17), (3.86, 14, 2.0, 0.12), (4.0, 21, 0.04, 0.07)]
    for i in range(8):
        a = i * tau / 8
        rows = []
        for r, turn, w, z in flame:
            if i % 2:
                r = 2.34 + (r - 2.34) * 0.81
            rows.append([polar(r, a + radians(turn + w * k), z + dz * min(1, w / 5))
                         for k, dz in [
                (1.11, -0.22), (0.91, -0.18), (0.69, -0.09), (0.12, 0.08),
                (-0.45, -0.04), (-0.69, -0.08), (-0.85, -0.17), (-1.09, -0.21),
                (-1.09, -0.34), (1.11, -0.34)]])
        sweep_mesh("Swept ray", wheel, rows, [
            ink, rim, gold, bronze, gold, rim, ink, ink, bronze, ink])

    hoop("Solar wheel • inlaid rim", wheel, [
        (2.08, 0.04, ink), (2.14, 0.16, bronze), (2.18, 0.25, rim),
        (2.26, 0.27, lacquer), (2.59, 0.27, gold), (2.65, 0.30, rim),
        (2.68, 0.21, bronze), (2.72, 0.17, ink), (2.78, 0.03, ink),
        (2.78, -0.15, ink), (2.08, -0.15, ink)])
    for i in range(8):
        a = radians(i * 45 - 6)
        lozenge("Indigo socket", wheel, a, 2.47, 0.32, 0.65, 0.36, 0.03, [ink]*4)
        lozenge("Gold flame • clasp", wheel, a, 2.47, 0.36, 0.53, 0.24, 0.13,
                [light, gold, bronze, gold])
        if i % 2 == 0:
            lozenge("Indigo inlay", wheel, a, 2.47, 0.50, 0.22, 0.105, 0.025,
                    [lacquer, lacquer, ink, ink])
        # Raised gold commas chase one another across the enamel.
        rows = []
        for t, offset, width in [(-14, 0.06, 0.002), (-9, 0.065, 0.023),
                                 (-4, 0.04, 0.038), (0, -0.016, 0.055),
                                 (4, -0.035, 0.085), (6, -0.03, 0.107),
                                 (8, -0.01, 0.101), (10, 0.01, 0.063),
                                 (10.7, 0.01, 0.004)]:
            rows.append([polar(2.43 + offset + width * dx, a + radians(22.5+t), h)
                         for dx, h in [(-1, 0.28), (0, 0.34), (1, 0.28), (0, 0.25)]])
        sweep_mesh("Tomoe • gold inlay", wheel, rows, [gold, rim, bronze, bronze])


def orbit_ring(orbit):
    hoop("Gimbal • full moon", orbit, [
        (1.64, 0.04, ink), (1.68, 0.11, gold), (1.76, 0.17, light),
        (1.81, 0.17, gold), (1.89, 0.11, bronze), (1.94, 0.03, ink),
        (1.95, -0.08, ink), (1.91, -0.15, bronze), (1.68, -0.15, ink)])
    for i in range(4):
        a = tau * i / 4
        lozenge("Gimbal • compass", orbit, a, 1.79, 0.18, 0.24, 0.37, 0.085,
                [ink, lacquer, ink, lacquer])
        lozenge("Gimbal • compass inlay", orbit, a, 1.79, 0.26, 0.11, 0.18, 0.06,
                [rim, light, gold, gold])


def jewel(crown):
    hoop("Mirror • lacquer setting", crown, [
        (0.82, 0.19, garnet), (1.12, 0.34, bronze), (1.19, 0.46, light),
        (1.23, 0.46, gold), (1.26, 0.34, lacquer), (1.39, 0.27, rim),
        (1.44, 0.25, bronze), (1.47, 0.16, ink), (1.50, 0.10, ink),
        (1.50, -0.13, ink), (0.82, -0.13, ink)])
    for i in range(4):
        lozenge("Mirror • sun prong", crown, tau * i / 4, 1.31, 0.56, 0.31, 0.17, 0.13,
                [light, gold, bronze, rim])
    n = 10
    verts = [polar(r, (i + phase) * tau / n, z) for r, phase, z in [
        (1.16, 0, 0.21), (1.06, 0, 0.48), (0.79, 0.5, 0.72), (0.52, 0, 0.80)]
        for i in range(n)]
    faces, colors = [], []
    for i in range(n):
        j = (i + 1) % n
        faces.extend([(i, j, j+n, i+n), (i+n, j+n, i+2*n), (i+2*n, j+n, j+2*n),
                      (i+2*n, j+2*n, j+3*n), (i+2*n, j+3*n, i+3*n)])
        colors.extend([garnet, garnet if i % 3 == 0 else fire, ruby, fire, ruby])
    faces.append(tuple(range(3*n, 4*n)))
    colors.append(ruby)
    mesh("Heart • brilliant-cut vermilion", crown, verts, faces, colors)


def glint(crown):
    star = add("Heart • sun glint", parent=crown)
    star.location = (-0.49, 0.51, 0.87)
    star.rotation_euler.z = -0.24
    for x, y, size in [(0, 0, 0.4), (0.3, 0.16, 0.1)]:
        verts = [(x+size*u, y+size*v, 0.0) for u, v in [
            (0.8, 0), (0.16, 0.14), (0, 1), (-0.16, 0.14), (-0.8, 0),
            (-0.16, -0.14), (0, -1), (0.16, -0.14)]]
        mesh("Glint", star, verts, [tuple(range(8))], [light])
    return star


def glow(crown):
    # Local additive bloom. Keep it inside the metal setting so transparent
    # sky pixels around the ward stay clear even on a dark background.
    mat = bpy.data.materials.new("Heart • light through the crystal")
    tree = mat.node_tree
    tree.nodes.clear()
    coords = tree.nodes.new("ShaderNodeTexCoord")
    coords.location = (-800, 0)
    distance = tree.nodes.new("ShaderNodeVectorMath")
    distance.operation = "LENGTH"
    distance.location = (-600, 0)
    tree.links.new(coords.outputs["Object"], distance.inputs[0])
    tint = tree.nodes.new("ShaderNodeValToRGB")
    tint.location = (-400, 0)
    tree.links.new(distance.outputs["Value"], tint.inputs[0])
    entries = tint.color_ramp.elements
    entries[0].color = color("ff6240")
    entries[1].color = color("000000")
    entries.new(0.44).color = color("710c00")
    entries.new(0.75).color = color("ff2900")
    emission = tree.nodes.new("ShaderNodeEmission")
    emission.location = (-100, 0)
    tree.links.new(tint.outputs[0], emission.inputs["Color"])
    transparent = tree.nodes.new("ShaderNodeBsdfTransparent")
    transparent.location = (-100, 170)
    result = tree.nodes.new("ShaderNodeAddShader")
    result.location = (100, 0)
    tree.links.new(emission.outputs[0], result.inputs[0])
    tree.links.new(transparent.outputs[0], result.inputs[1])
    output = tree.nodes.new("ShaderNodeOutputMaterial")
    output.location = (320, 0)
    tree.links.new(result.outputs[0], output.inputs[0])
    disc = mesh("Heart • aura", crown, [polar(1, tau*i/64, 0) for i in range(64)],
                [tuple(range(64))], [mat])
    disc.location.z = 0.825
    disc.scale = (1.37,) * 3
    disc.hide_set(True)  # The solid viewport cannot draw the additive material.
    return emission.inputs["Strength"]


def animate(wheel, orbit, crown, star, pulse):
    # Key the duplicate end pose beyond the playback range for a seamless wrap.
    for f in range(FRAMES + 1):
        a = tau * f / FRAMES
        wheel.rotation_euler = (0.23 * sin(a), 0.31 * cos(a), a)
        orbit.rotation_euler = (0.53 * cos(a), 0.53 * sin(a), -a + 0.45)
        crown.rotation_euler = (0.1 * cos(a), 0.13 * sin(a), 0.16 * sin(a))
        for obj in (wheel, orbit, crown):
            obj.keyframe_insert("rotation_euler", frame=f+1)
        star.scale = (0.36 + 0.86 * (0.5 + 0.5 * cos(2*a)) ** 2,) * 3
        star.keyframe_insert("scale", frame=f+1)
        pulse.default_value = 0.25 + 0.21 * cos(a)
        pulse.keyframe_insert("default_value", frame=f+1)
    scene.frame_set(1)


def pack():
    subprocess.run(["node", "-e", """
        const sharp = require('sharp');
        sharp.concurrency(2);
        (async () => {
          const tiles = [];
          for (let i = 0; i < 24; i++) {
            const file = 'work/ward/ward-' + String(i+1).padStart(4, '0') + '.png';
            const input = await sharp(file).resize(256, 256).png().toBuffer();
            tiles.push({ input, left: (i % 6)*256, top: Math.floor(i/6)*256 });
          }
          const create = {width: 1536, height: 1024, channels: 4, background: '#00000000'};
          const atlas = await sharp({create}).composite(tiles)
            .webp({quality: 88, effort: 6, smartSubsample: true}).toBuffer();
          if (atlas.length >= 650000) throw Error('Ward exceeds the atlas budget');
          require('node:fs').writeFileSync('art/ward.webp', atlas);
          console.log('Wrote art/ward.webp (' + atlas.length + ' bytes)');
        })();
    """], cwd=ROOT, check=True)


def main():
    configure()
    palette()
    wheel, orbit, crown = (add(name) for name in ("01 • Sun", "02 • Moon", "03 • Heart"))
    solar_wheel(wheel)
    orbit_ring(orbit)
    jewel(crown)
    animate(wheel, orbit, crown, glint(crown), glow(crown))
    preview = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
    if not preview:
        BLEND.parent.mkdir(parents=True, exist_ok=True)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.context.preferences.filepaths.file_preview_type = "NONE"
        bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), compress=True, relative_remap=False)
    for f in map(int, preview) if preview else range(1, FRAMES + 1):
        scene.frame_set(f)
        scene.render.filepath = str(WORK / f"ward-{f:04d}.png")
        bpy.ops.render.render(write_still=True)
    if not preview:
        pack()


if __name__ == "__main__":
    main()
