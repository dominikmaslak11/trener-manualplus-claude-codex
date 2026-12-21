#!/usr/bin/env python3
"""Od potwierdzonych wymiarów do bryły obrotowej, profilu DXF i zadania."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
WORK = HERE.parent / '.work'
EPS = 1e-7


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique(pairs):
    result = {}
    for key, value in pairs:
        require(key not in result, 'Powtórzone pole ' + key)
        result[key] = value
    return result


def fields(obj, required, optional=()):
    require(isinstance(obj, dict), 'Oczekiwano opisu pól.')
    missing = set(required) - obj.keys()
    extra = obj.keys() - set(required) - set(optional)
    require(not missing, 'Brakuje pól ' + ', '.join(sorted(missing)))
    require(not extra, 'Nieznane pola ' + ', '.join(sorted(extra)))


def number(n, label, low, high):
    require(type(n) in (float, int) and low <= n <= high, f'Sprawdź {label} ({low} do {high} mm).')
    return float(n)


def arc(start, end, radius, g):
    z, r = start
    dz, dr = end[0] - z, end[1] - r
    length = math.hypot(dz, dr)
    require(0 < length <= 2 * radius + EPS, 'Promień R nie pasuje do końców łuku.')
    require(g in (2, 3), 'Wskaż G2 lub G3 dla łuku.')
    sign = 1 if g == 3 else -1
    h = sign * math.sqrt(max(0, radius**2 - length**2/4)) / length
    cz, cr = z + dz/2 - dr*h, r + dr/2 + dz*h
    angle = math.atan2(r - cr, z - cz)
    sweep = sign * 2 * math.asin(min(1, length / (2*radius)))
    return cz, cr, radius, angle, sweep


def point(a, t):
    z, r, radius, angle, sweep = a
    return z + radius*math.cos(angle + t*sweep), r + radius*math.sin(angle + t*sweep)


def extremes(a):
    if not a:
        return []
    start, sweep = a[3:]
    return [point(a, u) for i in range(-5, 6) if 0 < (u := (i*math.pi/2-start)/sweep) < 1]


def validate(spec):
    fields(spec, ['nazwa','srednica','dlugosc','chwyt','start','odcinki','pytania'],
           ['gwint','uwagi','wyjatek'])
    title = spec['nazwa']
    require(isinstance(title,str) and 0 < len(title.strip()) <= 80 and
            not re.search(r'[<>\x00-\x1f]|javascript:',title,re.I), 'Sprawdź nazwę detalu.')
    require(isinstance(spec['pytania'],list) and all(isinstance(s,str) for s in spec['pytania']),
            'Lista pytań musi zawierać tekst.')
    require(not spec['pytania'], 'Do potwierdzenia:\n- ' + '\n- '.join(spec['pytania']))
    d = number(spec['srednica'],'średnicę',.01,2000)
    length = number(spec['dlugosc'],'długość',.01,1000)
    grip = number(spec['chwyt'],'chwyt',0,length)
    require(grip < length,'Chwyt obejmuje cały detal.')
    x = number(spec['start'],'średnicę startową',.001,d)
    require(isinstance(spec['odcinki'],list) and 1 <= len(spec['odcinki']) < 150, 'Sprawdź listę odcinków.')
    items = [dict(k='S', x=x, z=0)]
    profile = []
    start = (0., x/2)
    for i, row in enumerate(spec['odcinki'], 1):
        fields(row, ['L','X'], ['R','G'])
        dz = number(row['L'],f'L odcinka {i}',0,length)
        x = number(row['X'],f'X odcinka {i}',.001,d)
        z = round(start[0]-dz,9)
        end = (z, x/2)
        require(math.dist(start,end) > EPS, f'Odcinek {i} ma długość zero.')
        require(('R' in row)==('G' in row),f'Podaj R i kierunek G dla odcinka {i}.')
        a = None
        item = dict(k='L', x=x,z=z)
        if 'R' in row:
            radius = number(row['R'],'promień',.001,5000)
            a = arc(start,end,radius,row['G'])
            item.update(k='A',r=radius,g=row['G'])
        for p in (start, end, *extremes(a)):
            require(end[0]-EPS <= p[0] <= start[0]+EPS, f'Łuk {i} zawraca w Z.')
            require(0 < p[1]*2 <= d+EPS, f'Odcinek {i} przekracza średnicę pręta lub oś.')
        if end[0] < -length+grip-EPS:
            require(not a and abs(start[1]*2-d)<EPS and abs(x-d)<EPS,
                    f'Odcinek {i} wchodzi w chwyt.')
        profile.append((start,end,a))
        items.append(item)
        start = end
    require(abs(z+length)<EPS, f'Suma długości {-z:g} mm, wymiar całkowity {length:g} mm.')
    require(abs(x-d)<EPS,'Zakończ profil na średnicy pręta.')
    task = dict(title=title,x=d,l=length,b=grip,items=items)
    if 'gwint' in spec:
        t = spec['gwint']
        fields(t,['M','P','Z'])
        major=number(t['M'],'średnicę gwintu',.1,d)
        pitch=number(t['P'],'skok gwintu',.05,major/2)
        finish=number(t['Z'],'koniec gwintu',-length+grip,-.01)
        require(any(abs(u[1]*2-major)<EPS and abs(v[1]*2-major)<EPS and not a and
                    v[0] <= finish < u[0] for u,v,a in profile),
                'Gwint nie pasuje do średnicy lub długości walca.')
        u,v,a=profile[0]
        chamfer=not a and abs(2*v[1]-major)<EPS and v[1]>u[1] and abs(v[1]-u[1]+v[0])<EPS
        relief=any(not a and u[0] >= finish-EPS and v[0] < finish-EPS and
                   max(u[1],v[1]) <= major/2-.61343*pitch for u,v,a in profile)
        warnings = [name for ok,name in [(chamfer,'brak fazki wejściowej 45°'),(relief,'brak wybiegu w rowku')]
                    if not ok]
        if warnings:
            require(spec.get('wyjatek')=='potwierdzam brak fazki i rowka' and len(warnings)==2,
                    'Gwint · '+', '.join(warnings)+'. Uzupełnij opis lub potwierdź wariant szkoleniowy.')
            print('UWAGA · '+', '.join(warnings))
        task['thread']=dict(x=major,f=pitch,z2=finish)
    return task,profile


def volume(profile):
    # Niezależne całkowanie pola przekrojów kołowych wzdłuż Z.
    total = 0.
    for u,v,a in profile:
        if not a:
            total += (u[0]-v[0])*(u[1]**2+u[1]*v[1]+v[1]**2)/3
        else:
            n=1024
            def area(t):
                return point(a,t)[1]**2*a[2]*a[4]*math.sin(a[3]+t*a[4])
            total += (area(0)+area(1)+sum((4 if i%2 else 2)*area(i/n) for i in range(1,n)))/(3*n)
    return math.pi*total


def fmt(value):
    return format(value,'.16g')


def write_dxf(path, profile):
    # R12. X DXF to Z tokarki, Y to promień. Dla G2 oś OCS jest odwrócona.
    lines=[]
    def emit(*values):
        lines.extend(fmt(x) if type(x)==float else str(x) for x in values)
    emit(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',0,'ENDSEC',
         0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,1,0,'LTYPE',2,'CONTINUOUS',70,0,
         3,'Solid line',72,65,73,0,40,0,0,'ENDTAB',
         0,'TABLE',2,'LAYER',70,1,0,'LAYER',2,'KONTUR',70,0,62,7,6,'CONTINUOUS',
         0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES')
    for u,v,a in profile:
        if not a:
            emit(0,'LINE',8,'KONTUR',10,u[0],20,u[1],30,0,11,v[0],21,v[1],31,0)
        else:
            z,r,radius,_,sweep=a
            sign=1 if sweep>0 else -1
            def angle(p):
                return math.degrees(math.atan2(p[1]-r,sign*(p[0]-z)))%360
            emit(0,'ARC',8,'KONTUR',10,sign*z,20,r,30,0,40,radius,
                 50,angle(u),51,angle(v),210,0,220,0,230,sign)
    emit(0,'ENDSEC',0,'EOF')
    path.write_text('\r\n'.join(lines)+'\r\n',encoding='ascii')


def check_dxf(path, profile):
    lines=path.read_text(encoding='ascii').splitlines()
    pairs=list(zip(lines[::2],lines[1::2]))
    require(len(lines)%2==0 and pairs[-1]==('0','EOF'),'Niepełny DXF.')
    start=pairs.index(('2','ENTITIES'))+1
    data=pairs[start:pairs.index(('0','ENDSEC'),start)]
    records=[]
    for key,value in data:
        if key=='0':
            require(value in ('LINE','ARC'),'Niedozwolony element DXF.')
            records.append({0:value})
        else:
            require(int(key) not in records[-1],'Powtórzone pole DXF.')
            records[-1][int(key)]=value if key=='8' else float(value)
    require(len(records)==len(profile),'Zła liczba elementów DXF.')
    last=None
    for ent,(u,v,a) in zip(records,profile):
        require(ent[8]=='KONTUR' and (ent[0]=='ARC')==bool(a),'Niezgodna warstwa lub typ.')
        if a:
            s=ent[230]
            def coord(deg):
                th=math.radians(deg)
                return s*(ent[10]+ent[40]*math.cos(th)),ent[20]+ent[40]*math.sin(th)
            p,q=coord(ent[50]),coord(ent[51])
            middle=coord(ent[50]+(ent[51]-ent[50])%360/2)
            require(math.dist(middle,point(a,.5))<EPS and abs(ent[40]-a[2])<EPS,'Błędny łuk DXF.')
        else:
            p,q=(ent[10],ent[20]),(ent[11],ent[21])
        require((last is None or math.dist(last,p)<EPS) and math.dist(p,u)<EPS and
                math.dist(q,v)<EPS and p[0]>=q[0]-EPS,'Przerwa lub odwrotna kolejność w DXF.')
        last=q
    return len(records)


def bridge():
    src=HERE/'occt.cpp'
    target=WORK/'occt-detal'
    if not target.exists() or src.stat().st_mtime>target.stat().st_mtime:
        subprocess.run(['g++','-std=c++17',src,'-o',target,'-lTKDraw','-lTKTopTest','-lTKXSDRAWSTEP'],
                       check=True,env={**os.environ,'TMPDIR':str(WORK)})
    return target


def draw(folder, commands):
    # Żaden tekst z opisu, nawet nazwa detalu, nie trafia do komend interpretera.
    proc=subprocess.run([bridge()],input='\n'.join(commands)+'\n',text=True,cwd=folder,
                        capture_output=True,timeout=60)
    require(proc.returncode==0, 'Open CASCADE nie zakończył obliczeń. '+proc.stderr[-400:])
    return proc.stdout


def step(folder, profile):
    points=[(0.,0.),profile[0][0]]+[v for _,v,_ in profile]+[(profile[-1][1][0],0.)]
    commands=[f'vertex p{i} {fmt(r)} 0 {fmt(z)}' for i,(z,r) in enumerate(points)]
    for i in range(len(points)):
        a=profile[i-1][2] if 1<=i<=len(profile) else None
        if not a:
            commands.append(f'edge e{i} p{i} p{(i+1)%len(points)}')
        else:
            z,r,radius,angle,sweep=a
            normal=1 if sweep>0 else -1
            commands.append(f'circle c{i} {fmt(r)} 0 {fmt(z)} 0 {normal} 0 '
                            f'{fmt(math.sin(angle))} 0 {fmt(math.cos(angle))} {fmt(radius)}')
            commands.append(f'mkedge e{i} c{i} 0 {fmt(abs(sweep))}')
    commands.extend(['wire w '+' '.join(f'e{i}' for i in range(len(points))),
                     'mkplane face w','revol body face 0 0 0 0 0 1 360',
                     'testwritestep detal.step body'])
    draw(folder,commands)
    log=draw(folder,['testreadstep detal.step part','checkshape part','nbshapes part',
                     'puts "BOX [bounding part -optimal -noTriangulation]"',
                     'foreach v [explode part V] {puts "VERT [bounding $v -optimal]"}',
                     'vprops part 1e-10 -full'])
    require('This shape seems to be valid' in log and re.search(r'\bSOLID\s*:\s*1\b',log),
            'STEP po odczycie nie zawiera jednej prawidłowej bryły.')
    bounds=list(map(float,re.search(r'BOX ([^\n]+)',log)[1].split()))
    mass=float(re.search(r'Mass\s*:\s*([^\s]+)',log)[1])
    radius=max(p[1] for u,v,a in profile for p in (u,v,*extremes(a)))
    length=-profile[-1][1][0]
    target=[-radius,-radius,-length,radius,radius,0]
    require(len(bounds)==6 and max(abs(x-y) for x,y in zip(bounds,target))<.00001,
            'Wymiary STEP po ponownym odczycie są inne.')
    vertices=[]
    for row in re.findall(r'VERT ([^\n]+)',log):
        x,y,z=map(float,row.split()[:3])
        vertices.append((z,math.hypot(x,y)))
    measured=[]
    for z,r in points[1:-1]:
        require(vertices,'Nie znaleziono wierzchołków STEP.')
        actual=min(vertices,key=lambda p:math.dist((z,r),p))
        require(math.dist((z,r),actual)<.00001,f'Niezgodny punkt STEP przy Z{z:g}.')
        measured.append(dict(Z=actual[0],X=2*actual[1]))
    expected=volume(profile)
    require(abs(mass-expected)<max(.0001,expected*1e-7),'Niezgodna objętość STEP.')
    return dict(obrys_mm=bounds,punkty_STEP_mm=measured,objetosc_STEP_mm3=mass,objetosc_obliczona_mm3=expected)


def generate(folder, task, profile, code):
    require(not folder.exists(),'Katalog wyników istnieje. Podaj nową nazwę, żeby niczego nie nadpisać.')
    folder.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(dir=folder.parent) as tmp:
        stage=Path(tmp)/'wynik'
        stage.mkdir()
        report=step(stage,profile)
        path=stage/'kontur.dxf'
        write_dxf(path,profile)
        report['elementy_DXF']=check_dxf(path,profile)
        report['zatwierdzenie']=code
        report['gwint_w_STEP']='tylko obwiednia' if task.get('thread') else 'brak'
        doc=dict(format='Trener4110',version=1,machine='4110',kind='task',data=task)
        for name,obj in [('zadanie',doc),('sprawdzenie',report)]:
            (stage/(name+'.json')).write_text(json.dumps(obj,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        os.rename(stage,folder)
    return report


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('opis',type=Path)
    parser.add_argument('--zatwierdz',metavar='KOD')
    parser.add_argument('--wynik',type=Path)
    args=parser.parse_args()
    require(args.opis.stat().st_size<=100000,'Zbyt duży plik opisu.')
    raw=args.opis.read_bytes()
    obj=json.loads(raw.decode('utf-8-sig'),object_pairs_hook=unique)
    code=hashlib.sha256(raw).hexdigest()[:12]
    task,profile=validate(obj)
    print(f"{task['title']} · Ø{task['x']:g} × {task['l']:g} · chwyt {task['b']:g} mm")
    for item in task['items']:
        print(f"{item['k']}  X{item['x']:g}  Z{item['z']:g}", 'G%d R%g'%(item['g'],item['r']) if 'r' in item else '')
    if task.get('thread'):
        print('Gwint zewnętrzny',obj['gwint'],'· STEP i DXF przedstawiają obwiednię bez zwojów.')
    print('Uwagi:',obj.get('uwagi','brak'))
    if args.zatwierdz is None:
        print('Sprawdź wymiary. Aby utworzyć pliki, dodaj --zatwierdz',code)
        return
    require(args.zatwierdz==code,'Kod nie pasuje do treści opisu. Sprawdź wymiary ponownie.')
    WORK.mkdir(exist_ok=True)
    dest=args.wynik or HERE/'wyniki'/args.opis.stem
    result=generate(dest, task,profile,code)
    print(f"STEP sprawdzony · {result['objetosc_STEP_mm3']:.4f} mm³ · DXF ciągły · {dest}")


if __name__=='__main__':
    try:
        main()
    except (OSError,ValueError,subprocess.SubprocessError,RecursionError) as exc:
        raise SystemExit('Nie utworzono plików. '+str(exc))
