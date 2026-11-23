import test from 'node:test';import assert from 'node:assert/strict';import {solve,initial} from './engine.js';
test('series circuit follows Kirchhoff and Ohm laws',()=>{let d=initial(),r=solve(d.parts,d.wires);assert.ok(Math.abs(r.current-(9-2)/(470+10+.2+.05))<1e-7);assert.ok(Math.abs(r.values.r.i-r.values.l.i)<1e-7)});
test('power off stops flow',()=>{let d=initial();assert.ok(solve(d.parts,d.wires,false).current<1e-7)});
test('open switch stops flow',()=>{let d=initial();d.parts.find(p=>p.id==='s').value=0;assert.ok(solve(d.parts,d.wires).current<1e-6)});
test('short circuit is detected',()=>{let d=initial();d.wires.push(['b:0','b:1']);assert.ok(solve(d.parts,d.wires).issues.some(i=>i.title==='단락 위험'))});
test('parallel resistors split current',()=>{let p=[{id:'b',type:'battery',value:9},{id:'x',type:'resistor',value:100},{id:'y',type:'resistor',value:200}];let r=solve(p,[['b:0','x:0'],['b:0','y:0'],['b:1','x:1'],['b:1','y:1']]);assert.ok(Math.abs(r.values.x.i/r.values.y.i-2)<1e-6)});
test('reversed LED blocks current and reports polarity',()=>{let d=initial();d.wires=d.wires.map(w=>w.map(t=>t==='l:0'?'l:1':t==='l:1'?'l:0':t));let r=solve(d.parts,d.wires);assert.ok(r.current<1e-6);assert.ok(r.issues.some(x=>x.title==='LED 극성 오류'))});
