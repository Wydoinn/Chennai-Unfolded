"""blender -b -t 4 --factory-startup --python scripts/media/kite.py

One orthographic render of 32 poses of a curved paper kite. The shader
interpolates neighboring poses and draws the line and paper streamers.
"""
from math import pi, sin, cos
from pathlib import Path
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 10
scene.cycles.use_denoising = False
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = 1024, 512
scene.render.resolution_percentage = 100
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'Standard'
scene.render.filepath = str(Path('.cache/kites.png').resolve())

def link(name, data, location):
    o = bpy.data.objects.new(name, data)
    scene.collection.objects.link(o)
    o.location = location
    return o

camera = bpy.data.cameras.new('Orthographic')
camera.type, camera.ortho_scale = 'ORTHO', 16
scene.camera = link('Camera', camera, (0,0,20))
sun = bpy.data.lights.new('Seaward', 'SUN')
sun.energy = 3.7
link('Sun', sun, (0,0,8)).rotation_euler = (.4, -.5, 0)
sky = bpy.data.lights.new('Fill', 'SUN')
sky.energy = 1.2
link('Fill', sky, (0,0,9)).rotation_euler = (-.25, .35, 0)
inks = []
for name, rgb in [('vermilion',(.78,.055,.007)),('saffron',(1,.43,.022)),
                  ('paper',(1,.81,.45)),('indigo',(.004,.078,.087))]:
    ink = bpy.data.materials.new(name)
    ink.diffuse_color = (*rgb, 1)
    ink.use_nodes = True
    ink.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value = (*rgb, 1)
    inks.append(ink)

# Spine and bowed cross spar hold the vellum under tension. Narrow strips
# model the bamboo and coloured hems. Positive z points at the lens.
verts, faces, colors = [], [], []
def quad(points, color):
    start = len(verts)
    verts.extend(points)
    faces.append(tuple(range(start, start+4)))
    colors.append(color)
for side in [-1,1]:
    for i in range(24):
        def shape(j, v, lift=0):
            u = (i+j)/24
            crown, foot = .83-.67*u, -.67+.83*u
            return (side*.76*u, foot+(crown-foot)*v, lift-.3*u*u+.065*sin(v*pi)*sin(pi*u))
        for a, b, color in [(0,.06,3),(.06,.13,2),(.13,.62,0 if side==1 else 1),
                            (.62,.74,2),(.74,1,1 if side==1 else 0)]:
            quad([shape(0,a),shape(1,a),shape(1,b),shape(0,b)], color)
        # Spar, recessed at the wingtips
        v = .64+.13*i/24
        quad([shape(0,v,.01),shape(1,v,.01),shape(1,v+.013,.01),shape(0,v+.013,.01)],3)
quad([(-.009,-.7,.012),(.009,-.7,.012),(.009,.83,.012),(-.009,.83,.012)],3)
quad([(-.18,-.8,.008), (0,-.67,.008), (.18,-.8,.008), (0,-.53,.008)],0)
mesh = bpy.data.meshes.new('Bowed kite')
mesh.from_pydata(verts, [], faces)
for material in inks:
    mesh.materials.append(material)
for polygon, color in zip(mesh.polygons, colors):
    polygon.material_index = color
mesh.update()
for i in range(32):
    angle = 2*pi*i/32
    model = link('Kite', mesh, (2*(i%8)-7, 3-2*(i//8), 0))
    model.rotation_euler = (.36+.17*cos(angle*2), .6*sin(angle), .05+.25*cos(angle))
bpy.ops.render.render(write_still=True)
