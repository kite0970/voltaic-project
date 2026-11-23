import json,pathlib,hashlib,math
models=json.loads(pathlib.Path('glb-audit.json').read_text())
# Coordinates taken from indexed material geometry, in the GLB's original units.
pins={
 'led':[[-1.4112,2.8174,-12.1462],[1.1288,2.8174,-12.1462]],
 'resistor':[[-1.85,.2,-2.4],[1.85,.2,-2.4]],
 'diode':[[-2.3,.2,4.9],[2.3,.2,4.9]],
 'potentiometer':[[12.25,.85,-5],[12.25,.85,0],[12.25,.85,5]],
 'pushButton':[[-2.5,0,0],[2.5,0,0]],
 'pushButton_tactile':[[-2.628,0,-6.33],[2.628,0,-6.33],[-2.628,0,6.33],[2.628,0,6.33]],
 'toggleSwitch':[[0,5.9935,16.7688],[-4.7,5.9935,16.7688],[4.7,5.9935,16.7688]],
 'relay':[[-8.128,0,-3.95],[8.128,0,-3.95],[-8.128,0,3.924],[8.128,0,3.924]],
 'selectorSwitch':[[0,0,0],[-8,0,0],[8,0,0]],
 'limitSwitch':[[-10.15,0,-.05],[-2.65,0,-.05],[4.85,0,-.05]],
 'timer':[[-6,0,-6],[-6,0,6],[-2,0,-6],[2,0,-6],[6,0,-6],[-2,0,6],[2,0,6],[6,0,6]],
 'lamp':[[-10.5,6.8,0],[10.5,6.8,0]],
 'pilotLamp':[[-5.5,0,0],[5.5,0,0]],
 'buzzer':[[-3.8,0,0],[3.8,1,0]],
 'alarm':[[-8,0,0],[8,0,0]],
 'voltmeter':[[-11,23,25],[11,23,25]],
 'ammeter':[[-11,23,25],[11,23,25]],
 'fuse':[[-10,2.5,0],[10,2.5,0]],
 'fuse_holder':[[-10,1,-5.6],[10,1,-5.6]],
 'breaker':[[0,68,-10.8],[0,4,-10.8]],
 'cds':[[-1.7,0,0],[1.7,0,0]],
 'dcMotor':[[-3.7263,1.898,17.5745],[3.4788,1.898,17.5745]],
 'battery_3v':[[-4.5,6,31.25],[4.5,6,31.25]],
 'battery_1_5v':[[-4.5,6,31.25],[4.5,6,31.25]],
 'battery_6v':[[-4.5,6,31.25],[4.5,6,31.25]],
 'battery_12v':[[-4.5,6,31.25],[4.5,6,31.25]],
}
types={'dcMotor':'motor','toggleSwitch':'toggleSwitch','pushButton_tactile':'tactile','pilotLamp':'pilotLamp','selectorSwitch_pcb':'selectorPCB','slideSwitch':'slideSwitch','thermalRelay':'thermalRelay','emergencyStop':'emergencyStop','fuse_holder':'fuseHolder','battery_24v':'smps'}
labels={'toggleSwitch':['COM','NO','NC'],'potentiometer':['1','W','3'],
 'relay':['A1','A2','COM','NO'],'timer':['A1','A2','COM1','NO1','NC1','COM2','NO2','NC2'],'selectorSwitch':['COM','I','II'],'limitSwitch':['COM','NO','NC'],'pushButton_tactile':['1a','2a','1b','2b']}
# Merged / unlabeled geometry is deliberately not given a fabricated electrical pinout.
blocked={'servo':'3선 커넥터/핀 형상이 없고 제어 신호 모델 미구현','thermalRelay':'주회로 출력과 보조접점 핀 기능을 확인할 수 없음','contactor':'18개 금속 접점의 주/보조/코일 배치를 확인할 수 없음','capacitor':'시간 의존 커패시터 모델 미구현','cds':'센서 저항-조도 특성 미확인','selectorSwitch_pcb':'합쳐진 핀 형상과 접점 배치 미확인','slideSwitch':'합쳐진 핀 형상과 접점 배치 미확인','emergencyStop':'접점 블록 핀 위치 미확인','battery_24v':'AC 입력과 DC 출력의 구분 메타데이터 없음','battery':'9V 스냅 단자의 개별 중심/극성 미확인','battery_9v':'9V 스냅 단자의 개별 중심/극성 미확인'}
rows={}
for filename,a in models.items():
 stem=filename[:-4];base=stem.replace(' (1)','');typ=types.get(base, 'battery' if base.startswith('battery') else base)
 rawlo=[min(c['min'][k] for c in a['components']) for k in range(3)];rawhi=[max(c['max'][k] for c in a['components']) for k in range(3)];angle=-math.pi/2 if base=='led' else math.pi/2 if base=='toggleSwitch' else 0;transform=lambda p:[p[0],p[1]*math.cos(angle)-p[2]*math.sin(angle),p[1]*math.sin(angle)+p[2]*math.cos(angle)];corners=[transform([x,y,z]) for x in [rawlo[0],rawhi[0]] for y in [rawlo[1],rawhi[1]] for z in [rawlo[2],rawhi[2]]];lo=[min(p[k] for p in corners) for k in range(3)];hi=[max(p[k] for p in corners) for k in range(3)];scale=.88/max(hi[k]-lo[k] for k in range(3));center=[(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]
 coords=pins.get(base,[]);names=labels.get(base,['P','N'] if len(coords)==2 else [str(i+1) for i in range(len(coords))]);reason=blocked.get(base)
 rows[stem]=dict(id=stem,url='/models/'+filename,type=typ,scale=scale,offset=[-v for v in center],size=[(hi[k]-lo[k])*scale for k in range(3)],rotation=[angle,0,0],rawBounds=[rawlo,rawhi],pins=[dict(label=names[i],position=[(v-center[k])*scale for k,v in enumerate(transform(pt))],raw=pt) for i,pt in enumerate(coords)],supported=bool(coords) and not reason,reason=reason,triangles=a['triangles'],sha256=a['sha256'],ratingSource='교육용 설정 · GLB 정격 미확인',pinSource='색인된 금속 메시의 실제 끝점/접점 중심. 핀 역할은 교육용 매핑이며 제품 핀아웃 인증 아님')
pathlib.Path('src/model-registry.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
