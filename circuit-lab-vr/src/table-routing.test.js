import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {tableAnchor,tableLayout,guideDisplayPosition,guideTabletPosition,clampPartToWorktop} from './workspace-config.js';
import {breadboardHoles,breadboardHolesForTable} from './breadboard.js';

test('basic learning maps to the right small table and product practice to the left table',()=>{
 assert.deepEqual(tableAnchor('basic'),{x:2.2,z:-1.25});
 assert.deepEqual(tableAnchor('practice'),{x:0,z:-1.25});
 assert.ok(tableLayout('basic').width<tableLayout('practice').width);
});

test('monitor stays at the active table center and the tablet switches sides at the same depth',()=>{
 assert.deepEqual(guideDisplayPosition,[0,2.58,-3.25]);
 assert.ok(guideTabletPosition('basic')[0]>0);
 assert.ok(guideTabletPosition('practice')[0]<0);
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

test('common supply and meter keep their room-space positions while the workbench changes',()=>{
 const scale=.32,anchor=tableAnchor('basic'),layout=tableLayout('basic');
 assert.equal(anchor.x+scale*layout.supply[0],0);
 assert.equal(anchor.x+scale*layout.meter[0],2.35);
});

test('learning entry and product entry both route through their fixed table anchors',()=>{
 const source=fs.readFileSync(new URL('./main.jsx',import.meta.url),'utf8');
 assert.match(source,/startBasic=id=>\{moveToTable\('basic'\)/);
 assert.match(source,/startPractice=\(id,mode\)=>\{if\(isSmartLockPractice\(id\)\)\{startSmartLock\(\);return\}moveToTable\('practice'\)/);
 assert.match(source,/position=\{\[tableAnchor\(activeTable\)\.x,benchHeight,tableAnchor\(activeTable\)\.z\]\}/);
});
