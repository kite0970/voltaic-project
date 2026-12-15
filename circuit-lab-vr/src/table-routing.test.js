import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tableAnchor,tableLayout,guideDisplayPosition,guideTabletPosition,guideTabletRotation,guidePromptPosition,partsWidgetPose,clampPartToWorktop,chooseSpawnPosition,trashZoneForTable,workspaceDropZone} from './workspace-config.js';
import {basicPractices} from './basic-practices.js';
import {lessons} from './learning.js';
import {lockModules} from './smart-lock-config.js';
import {breadboardHoles,breadboardHolesForTable,snapPartToBreadboard} from './breadboard.js';

test('basic learning maps to the right small table and product practice to the left table',()=>{
 assert.deepEqual(tableAnchor('basic'),{x:2.2,z:-1.25});
 assert.deepEqual(tableAnchor('practice'),{x:0,z:-1.25});
 assert.ok(tableLayout('basic').width<tableLayout('practice').width);
});

test('monitor stays at the active table center and the tablet stays on the left at the same depth',()=>{
 assert.deepEqual(guideDisplayPosition,[0,2.58,-3.25]);
 assert.ok(guideTabletPosition('basic')[0]<0);
 assert.ok(guideTabletPosition('practice')[0]<0);
 assert.deepEqual(guideTabletPosition('basic'),guideTabletPosition('practice'));
 assert.equal(guideTabletPosition('basic')[1],2.74);
 assert.equal(guideTabletPosition('basic')[2],guideDisplayPosition[2]);
});

test('basic board and spawn bounds use the smaller table dimensions',()=>{
 const basic=breadboardHolesForTable('basic');
 assert.ok(basic.length>0&&basic.length<breadboardHoles.length);
 assert.ok(basic.every(h=>h.x>=-1.2&&h.x<=1.2));
 const p=clampPartToWorktop([-8,.12,8],[.5,.2,.5],'basic');
 assert.ok(p[0]>=-1.49&&p[0]<=1.49&&p[2]>=-2.05&&p[2]<=2.05);
});

test('basic table moves the DC supply and meter onto the right workbench without overlap',()=>{
 const scale=.32,anchor=tableAnchor('basic'),layout=tableLayout('basic');
 const supplyRoomX=anchor.x+scale*layout.supply[0],meterRoomX=anchor.x+scale*layout.meter[0];
 assert.ok(supplyRoomX>=1.71&&supplyRoomX<=2.69);
 assert.ok(meterRoomX>=1.71&&meterRoomX<=2.69);
 assert.ok(layout.supply[0]+.925<layout.meter[0]-.48);
});

test('learning entry and product entry both route through their fixed table anchors',()=>{
 const source=fs.readFileSync(new URL('./main.jsx',import.meta.url),'utf8');
 assert.match(source,/startBasic=id=>\{moveToTable\('basic'\)/);
 assert.match(source,/startPractice=\(id,mode\)=>\{if\(isSmartLockPractice\(id\)\)\{startSmartLock\(\);return\}moveToTable\('practice'\)/);
 assert.match(source,/position=\{\[tableAnchor\(activeTable\)\.x,activeWorldY,tableAnchor\(activeTable\)\.z\]\}/);
});

test('guide tablet keeps inward left yaw toward the active table center',()=>{
 assert.deepEqual(guideTabletRotation('practice'),[0,.34,0]);
 assert.deepEqual(guideTabletRotation('basic'),[0,.34,0]);
 const labRoom=fs.readFileSync(new URL('./lab-room.jsx',import.meta.url),'utf8');
 assert.match(labRoom,/rotation=\{guideTabletRotation\(activeTable\)\}/);
});

test('breadboard snapping respects the active table hole subset',()=>{
 const basicHoles=breadboardHolesForTable('basic');
 const inside={id:'r1',type:'resistor',value:220,pos:[-.375,.12,-.3044],rotation:0};
 const outside={id:'r2',type:'resistor',value:220,pos:[-1.575,.12,-.3044],rotation:0};
 assert.ok(snapPartToBreadboard(inside,{},basicHoles)?.contacts);
 assert.ok(snapPartToBreadboard(outside,{},breadboardHoles)?.contacts);
 assert.equal(snapPartToBreadboard(outside,{},basicHoles),null);
});

test('XR table teleport and breadboard filtering are wired across main and xr',()=>{
 const mainSource=fs.readFileSync(new URL('./main.jsx',import.meta.url),'utf8');
 const xrSource=fs.readFileSync(new URL('./xr.jsx',import.meta.url),'utf8');
 assert.match(mainSource,/tableTeleportRequest\.current=xrPos/);
 assert.match(mainSource,/clearTableTeleport:\(\)=>\{tableTeleportRequest\.current=null/);
 assert.match(mainSource,/snapPartToBreadboard\(part,next\.placements,breadboardHolesForTable\(activeTable\)\)/);
 assert.match(mainSource,/nearestBreadboardHole\(p,\.15,breadboardHolesForTable\(activeTable\)\)/);
 assert.match(xrSource,/if\(current\.tableTeleportRequest\)\{/);
 assert.match(xrSource,/breadboardHolesForTable\(current\.activeTable\)/);
});

test('basic guide mode places the trash bin on the right and spaces the two right gallery structures further away',()=>{
 const basicTrash=trashZoneForTable('basic');
 const practiceTrash=trashZoneForTable('practice');
 assert.ok(basicTrash.x>tableLayout('basic').usableHalfWidth);
 assert.ok(practiceTrash.x<0);
 assert.equal(workspaceDropZone({pos:[basicTrash.x,.2,basicTrash.z]},'basic'),'trash');
 assert.equal(workspaceDropZone({pos:[practiceTrash.x,.2,practiceTrash.z]},'basic'),null);
 const trashSource=fs.readFileSync(new URL('./trash-bin.jsx',import.meta.url),'utf8');
 const labArch=fs.readFileSync(new URL('./lab-architecture.jsx',import.meta.url),'utf8');
 assert.match(trashSource,/trashZoneForTable\(activeTable\)/);
 assert.match(labArch,/export const GALLERY_DISPLAY_OFFSET = Object\.freeze\(\[1\.4, 0, 0\]\)/);
 assert.match(labArch,/<group position=\{GALLERY_DISPLAY_OFFSET\}>/);
});

test('center monitor hosts the assembly guide and the tablet hosts the current waveform without changing frame sizes',()=>{
 const labRoom=fs.readFileSync(new URL('./lab-room.jsx',import.meta.url),'utf8');
 const monitorStart=labRoom.indexOf('position={guideDisplayPosition}');
 const tabletStart=labRoom.indexOf('<FixedTablet position={guideTabletPosition(activeTable)}');
 assert.ok(monitorStart>0&&tabletStart>monitorStart);
 const monitorSection=labRoom.slice(monitorStart,tabletStart);
 const tabletSection=labRoom.slice(tabletStart,labRoom.indexOf('</FixedTablet>',tabletStart));
 assert.match(monitorSection,/size=\{\[5\.44, 1\.94, 0\.014\]\}/);
 assert.match(monitorSection,/libraryOpen \?/);
 assert.match(monitorSection,/basicContent \?/);
 assert.doesNotMatch(monitorSection,/history\.length > 1/);
 assert.match(tabletSection,/args=\{\[2\.12, 1\.6, 0\.09\]\}/);
 assert.match(tabletSection,/size=\{\[1\.98, 1\.46, 0\.016\]\}/);
 assert.match(tabletSection,/실시간 전류 파동/);
 assert.match(tabletSection,/history\.length > 1/);
});

test('guide start card sits cleanly below the tablet without overlapping tablet or center monitor',()=>{
 for(const mode of ['practice','basic']){
  const tablet=guideTabletPosition(mode);
  const prompt=guidePromptPosition(mode);
  assert.equal(prompt[0],tablet[0]);
  assert.equal(prompt[2],tablet[2]);
  const tabletBottom=tablet[1]-1.6/2;
  const promptTop=prompt[1]+.8/2;
  assert.ok(promptTop<tabletBottom);
  const promptInnerEdge=Math.abs(prompt[0])-(2.12/2)*Math.cos(.34);
  assert.ok(promptInnerEdge>5.44/2);
 }
 const labRoom=fs.readFileSync(new URL('./lab-room.jsx',import.meta.url),'utf8');
 const mainSource=fs.readFileSync(new URL('./main.jsx',import.meta.url),'utf8');
 assert.match(labRoom,/position=\{guidePromptPosition\(activeTable\)\} rotation=\{guideTabletRotation\(activeTable\)\}/);
 assert.match(labRoom,/\['테스트존', \[tableAnchor\('basic'\)\.x, 0, 0\.15\], \[tableAnchor\('basic'\)\.x, 0\.95, tableAnchor\('basic'\)\.z\]\]/);
 assert.match(mainSource,/onNavigate=\{\(p,target\)=>viewAPI\.current\?\.teleport\(p,target\)\}/);
});

test('basic table brings the parts widget closer to the center monitor without overlapping it',()=>{
 const basic=partsWidgetPose('basic'),practice=partsWidgetPose('practice');
 assert.ok(basic.position[0]<practice.position[0]);
 assert.ok(basic.position[2]<practice.position[2]);
 const localCenterX=basic.position[0]/.32;
 const widgetHalfWidth=(4.78*.64)/2;
 const widgetLeftEdge=localCenterX-widgetHalfWidth*Math.cos(Math.abs(basic.yaw));
 assert.ok(widgetLeftEdge>5.44/2);
 const labRoom=fs.readFileSync(new URL('./lab-room.jsx',import.meta.url),'utf8');
 assert.match(labRoom,/partsWidgetPose\(activeTable\)/);
});

test('guide circuit layouts and chooseSpawnPosition keep generous non-overlapping spacing on worktops',()=>{
 for(const lesson of basicPractices){
  for(let i=0;i<lesson.roles.length;i++){
   const a=lesson.roles[i].pos;
   assert.ok(Math.abs(a[0])<=tableLayout('basic').usableHalfWidth-.2,`${lesson.id} role ${i} fits basic width`);
   for(let j=i+1;j<lesson.roles.length;j++){
    const b=lesson.roles[j].pos;
    const dist=Math.hypot(a[0]-b[0],a[2]-b[2]);
    assert.ok(dist>=1.0,`${lesson.id} spacing ${dist.toFixed(2)} >= 1.0`);
   }
  }
 }
 for(const lesson of lessons.filter(l=>!l.basic)){
  for(let i=0;i<lesson.roles.length;i++){
   for(let j=i+1;j<lesson.roles.length;j++){
    const a=lesson.roles[i].pos,b=lesson.roles[j].pos;
    const dist=Math.hypot(a[0]-b[0],a[2]-b[2]);
    assert.ok(dist>=1.2,`${lesson.id} spacing ${dist.toFixed(2)} >= 1.2`);
   }
  }
 }
 for(let i=0;i<lockModules.length;i++){
  for(let j=i+1;j<lockModules.length;j++){
   const a=lockModules[i].pos,b=lockModules[j].pos;
   const dist=Math.hypot(a[0]-b[0],a[2]-b[2]);
   assert.ok(dist>=1.15,`smart-lock ${lockModules[i].id}-${lockModules[j].id} spacing ${dist.toFixed(2)} >= 1.15`);
  }
 }
 // Spawning in a guide circuit places each part at its schematic role position
 const placed=[];
 for(const role of basicPractices[2].roles){
  const pos=chooseSpawnPosition({rolePos:role.pos,existingParts:placed,activeTable:'basic'});
  assert.ok(Math.hypot(pos[0]-role.pos[0],pos[2]-role.pos[2])<1e-6);
  placed.push({id:role.id,type:role.type,pos});
 }
 // Free-build spawns never stack on top of each other
 const free=[];
 for(let i=0;i<4;i++){
  const pos=chooseSpawnPosition({existingParts:free,activeTable:'basic'});
  for(const prev of free)assert.ok(Math.hypot(pos[0]-prev.pos[0],pos[2]-prev.pos[2])>=.95);
  free.push({id:'p'+i,type:'resistor',pos});
 }
});
