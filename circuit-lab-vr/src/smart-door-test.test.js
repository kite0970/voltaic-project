import test from 'node:test';import assert from 'node:assert/strict';
import {doorDimensions,doorTestReadiness,constrainDoorWalk} from './smart-door-test.js';
import {createSmartLock,lockModules,lockWires} from './smart-lock-config.js';
import {calculateSmartLock,lockEvent,advanceSmartLock} from './smart-lock-engine.js';
const complete=()=>({...createSmartLock(),modules:lockModules.map(m=>({id:m.id,pos:[...m.pos]})),wires:structuredClone(lockWires)});
test('life-size dimensions use metres and PC eye height',()=>{assert.equal(doorDimensions.width,.9);assert.equal(doorDimensions.height,2.1);assert.equal(doorDimensions.eyeHeight,1.6)});
test('test experience is gated by real wiring, power, sensor and servo',()=>{const d=complete();assert.equal(doorTestReadiness(calculateSmartLock(d,true),true).ok,true);assert.equal(doorTestReadiness(calculateSmartLock(d,false),false).ok,false);d.wires.pop();assert.equal(doorTestReadiness(calculateSmartLock(d,true),true).ok,false)});
test('proximity RFID uses existing authentication and actual servo motion',()=>{let d=complete(),r=calculateSmartLock(d,true);d=lockEvent(d,{type:'card',uid:'01020304'},r);for(let i=0;i<12;i++)d=advanceSmartLock(d,calculateSmartLock(d,true),true,.1);assert.ok(d.angle>=80);d=lockEvent(d,{type:'door'},calculateSmartLock(d,true));assert.equal(d.doorOpen,true);const saved=structuredClone(d);doorTestReadiness(calculateSmartLock(d,true),true);assert.deepEqual(d,saved)});
test('closed door blocks walking; open doorway permits passage; walls remain solid',()=>{const cx=doorDimensions.centerX;assert.ok(constrainDoorWalk([cx,1.6,-2.4],[cx,1.6,-2.8],0)[2]>-2.7);assert.equal(constrainDoorWalk([cx,1.6,-2.4],[cx,1.6,-2.8],82)[2],-2.8);assert.ok(constrainDoorWalk([cx-.85,1.6,-2.4],[cx-.85,1.6,-2.8],82)[2]>-2.7)});
