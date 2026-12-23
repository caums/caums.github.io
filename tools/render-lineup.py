"""Offline hero asset. Blender 4.3+, official BoosterRobotics/booster_assets robots/ directory."""
from pathlib import Path
import math, sys, xml.etree.ElementTree as ET
import bpy
import numpy as np
from mathutils import Vector, Matrix, Euler

base, out, size, samples = sys.argv[sys.argv.index("--")+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(samples)
scene.cycles.adaptive_threshold = .014
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 3
scene.cycles.sample_clamp_indirect = 4.0
scene.render.resolution_x = int(size)
scene.render.resolution_y = int(int(size)*.8)
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.filepath = str(Path(out)/'players.png')
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = -0.65
scene.world = bpy.data.worlds.new('Arena')
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (.43,.52,.71,1)
scene.world.node_tree.nodes["Background"].inputs[1].default_value = .68

def surface(name,color,metal,rough):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    s=mat.node_tree.nodes.get("Principled BSDF").inputs
    s['Base Color'].default_value=(*color,1)
    s['Metallic'].default_value=metal
    s['Roughness'].default_value=rough
    return mat
white=surface("Pearl shell",(.4,.43,.49),.44,.32)
titanium=surface("Titanium",(.186,.183,.181),.67,.325)
carbon=surface("Carbon",(.032,.036,.042),.39,.37)
graphite=surface("Graphite",(.084,.088,.11),.6,.38)
black=surface("Rubber",(.014,.015,.019),.09,.5)
glass=surface("Visor",(.015,.021,.033),.41,.221)
amber=surface("Trim",(.89,.165,.023),.45,.3)
lettering=surface("Lettering",(.02,.025,.035),.15,.44)
def vec(node,attr):
    if node is None: return (0,0,0)
    return tuple(map(float,node.get(attr,"0 0 0").split()))
def origin(node):
    o=node.find('origin')
    return Matrix.Translation(vec(o,'xyz')) @ Euler(vec(o,'rpy'),'XYZ').to_matrix().to_4x4()

def pose(joint,i):
    s=1 if 'left' in joint else -1
    bend=[.17,.285,.225][i]
    step=[.22,-.33,.19][i]*s
    moving=step>0
    forward=[.175,.22,.17][i]
    roll=[.048,.072,.05][i]*s
    angles={'head_yaw':[.09,.355,-.13][i], 'head_pitch':[.09,.236,.165][i],
      'shoulder_pitch':forward + .085 - 1.58*step, 'shoulder_roll':-s*[1.44,1.325,1.265][i],
      'elbow_yaw':-s*[.43,.68,.53][i]-.055, 'wrist_yaw':s*.11,
      'hip_pitch':-bend+step-.06-[.069,.13,.088][i], 'knee_pitch':2*bend+([.51,.418,.428][i] if moving else .0), 'ankle_pitch':-bend+.06-(.275 if moving else step),
      'hip_roll':roll, 'ankle_roll':-roll, 'waist_yaw':[.126,-.119,0][i]}
    return next((v for k,v in angles.items() if k in joint),0)

def robot(i,path,loc,rot,height):
    f=Path(base)/path
    if not f.exists() and i == 0:
        f=Path(base)/"T2"/path
    xml=ET.parse(f).getroot()
    frames={'trunk': Matrix.Rotation([.069,.13,.088][i],4,'Y')}
    joints=list(xml.findall('joint'))
    while joints:
        prev=len(joints)
        for j in joints[:]:
            parent=j.find('parent').get('link')
            if parent not in frames: continue
            child=j.find('child').get('link')
            tr=frames[parent] @ origin(j)
            angle=pose(j.get('name'),i)
            if angle:
                tr=tr @ Matrix.Rotation(angle,4,Vector(vec(j.find("axis"),'xyz')))
            frames[child]=tr
            joints.remove(j)
        if len(joints)==prev:raise ValueError("URDF graph")
    obs=[]
    low,high=10,-10
    for link in xml.findall("link"):
        name=link.get('name')
        for visual in link.findall("visual"):
            mesh=visual.find("geometry/mesh")
            if mesh is None:continue
            fn=mesh.get("filename")
            bpy.ops.wm.stl_import(filepath=str(f.parent/fn))
            o=bpy.context.object
            m=o.data
            mat=[titanium,carbon,graphite][i]
            if 'logo' in fn.lower():mat=lettering
            elif name=='trunk' or (i==1 and 'waist_yaw' in name):mat=white
            elif 'ankle_roll' in name or 'head_yaw' in name:mat=black
            m.materials.append(mat)
            m.set_sharp_from_angle(angle=.65)
            m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),dtype=bool))
            p=np.empty((len(m.vertices),3),dtype=np.float32)
            m.vertices.foreach_get('co',p.ravel())
            if 'head_pitch' in name:
                idx=np.empty(len(m.loops),dtype=np.int32)
                m.loops.foreach_get("vertex_index",idx)
                c=p[idx].reshape(-1,3,3).mean(1)
                m.materials.append(glass)
                x,y,z=c.T
                # Fit the dark visor to each head's silhouette.
                zz=[.047,.092,.092][i]
                mask=(x>[.062,.05,.041][i]) & ((abs(y)/[.057,.058,.067][i])**3 + (abs(z-zz)/[.058,.052,.049][i])**3 < 1.)
                m.polygons.foreach_set("material_index",mask.astype(np.int32))
            elif i==2 and name=='trunk' and 'logo' not in fn.lower():
                idx=np.empty(len(m.loops),dtype=np.int32)
                m.loops.foreach_get('vertex_index',idx)
                c=p[idx].reshape(-1,3,3).mean(1)
                m.materials.append(graphite)
                m.polygons.foreach_set('material_index',(c[:,2]<.015).astype(np.int32))
            trans=frames[name] @ origin(visual)
            if name.endswith('head_pitch_link'):
                if i==1:
                    bpy.ops.mesh.primitive_cube_add(size=1)
                    shroud=bpy.context.object
                    shroud.data.materials.append(black)
                    bevel=shroud.modifiers.new('Rounded corners','BEVEL')
                    bevel.width=.18
                    bevel.segments=4
                    obs.append((shroud,trans @ Matrix.Translation((.071,0,.115)) @ Matrix.Diagonal((.011,.101,.021,1))))
                # A colored bezel, camera housings and lenses on the faceplate.
                for sign in [-1,1]:
                    if i==1:
                        bpy.ops.mesh.primitive_torus_add(major_radius=.036,minor_radius=.0025,major_segments=60,minor_segments=8)
                        rim=bpy.context.object
                        rim.data.materials.append(amber)
                        obs.append((rim,trans @ Matrix.Translation((.011,.067*sign,.099)) @ Matrix.Rotation(math.pi/2,4,'X')))
                    lenspos=([.091,.075,.061][i],[.035,.032,.035][i]*sign,[.082,.115,.093][i])
                    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=.008)
                    lens=bpy.context.object
                    lens.data.materials.append(glass)
                    obs.append((lens,trans @ Matrix.Translation(lenspos)))
                    bpy.ops.mesh.primitive_torus_add(major_radius=.0055,minor_radius=.00083,major_segments=32,minor_segments=8)
                    rim=bpy.context.object
                    rim.data.materials.append(graphite)
                    obs.append((rim,trans @ Matrix.Translation((lenspos[0]+.006,*lenspos[1:])) @ Matrix.Rotation(math.pi/2,4,'Y')))
            z=p@np.array(trans[2][:3])+trans[2][3]
            low,high=min(low,z.min()),max(high,z.max())
            obs.append((o,trans))
    world=Matrix.Translation((*loc,0)) @ Matrix.Rotation(rot,4,'Z') @ Matrix.Scale(height/(high-low),4) @ Matrix.Translation((0,0,-low))
    for o,t in obs: o.matrix_world=world @ t

robot(0,'T2_31dof/T2_31dof.urdf',(-.106,-.705),.4,1.40)
robot(1,'T1/T1_23dof.urdf',(.316,-.022),.1,1.18)
robot(2,'K1/K1_22dof.urdf',(.04,.674),-.56,.95)
def ball():
    # Project the panels of a truncated icosahedron onto a sphere.
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=1)
    ico=bpy.context.object
    V=[v.co.copy() for v in ico.data.vertices]
    faces=[tuple(p.vertices) for p in ico.data.polygons]
    bpy.data.objects.remove(ico,do_unlink=True)
    def edge(a,b):return (V[a]*2+V[b]).normalized()
    panels=[]
    for a,b,c in faces:
        panels.append([edge(a,b),edge(b,a),edge(b,c),edge(c,b),edge(c,a),edge(a,c)])
    for a,v in enumerate(V):
        others=set(b for face in faces if a in face for b in face if b!=a)
        axis=v.orthogonal().normalized()
        panels.append(sorted([edge(a,b) for b in others],key=lambda b:math.atan2(b.dot(v.cross(axis)),b.dot(axis))))
    pts,tri,col=[],[],[]
    for panel in panels:
        center=sum(panel,Vector()).normalized()
        for j,b in enumerate(panel):
            a=panel[j-1]
            for r in range(10):
                ring=[]
                for k in range(11):
                    p=a.lerp(b,k/10).normalized()
                    for h in [r/10,(r+1)/10]:
                        pos=center.lerp(p,h*.986).normalized()
                        pts.append(pos*(.109 if h<1 else .1081))
                        ring.append(len(pts)-1)
                for h in range(0,20,2):
                    tri.append((ring[h],ring[h+1],ring[h+3],ring[h+2]))
                    col.append(int(len(panel)==5))
    mesh=bpy.data.meshes.new('Football panels')
    mesh.from_pydata(pts,[],tri)
    mesh.materials.append(surface('Leather',(.47,.46,.43),.05,.48))
    mesh.materials.append(surface('Ink',(.013,.021,.04),.08,.42))
    for j,p in enumerate(mesh.polygons):p.material_index=col[j]
    ob=bpy.data.objects.new('Football',mesh)
    scene.collection.objects.link(ob)
    ob.location=(.775,.293,.107)
    ob.rotation_euler=(.27,.39,.42)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=80,ring_count=40,radius=.1077,location=ob.location)
    bpy.context.object.data.materials.append(black)
ball()

bpy.ops.mesh.primitive_plane_add(size=80)
floor=bpy.context.object
floor.data.materials.append(surface("Turf",(.049,.112,.06),0,.89))
floor.is_shadow_catcher=True

def point(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(pos,power,col,w,h):
    bpy.ops.object.light_add(type='AREA',location=pos)
    lamp=bpy.context.object
    point(lamp,(0,0,.58))
    lamp.data.shape="RECTANGLE"
    lamp.data.size=w
    lamp.data.size_y=h
    lamp.data.energy=power
    lamp.data.color=col
light((1.6,-2,4.2),365,(1,.95,.9),3.8,1.1)
light((1.2,3.7,3.25),210,(.74,.84,1),4,.8)
light((-1.4,1.1,2.85),430,(.68,.8,1),3.5,.5)
light((-1.7,-2.4,2.1),195,(.78,.86,1),2.2,.58)
light((3,.6,1.94),92,(.86,.93,1),3,.27)
light((2.75,-2,.86),30,(1,.91,.84),1.2,2)
light((-1.15,.36,4.0),185,(.9,.95,1),.6,.4)
bpy.ops.object.camera_add(location=(4.4,0,.70))
cam=bpy.context.object
cam.data.lens=68
cam.data.sensor_fit='HORIZONTAL'
point(cam,(0,0,.68))
scene.camera=cam
bpy.ops.render.render(write_still=True)

