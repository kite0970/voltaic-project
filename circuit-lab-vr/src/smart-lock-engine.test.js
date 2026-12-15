import test from 'node:test';
import assert from 'node:assert/strict';
import {createSmartLock,lockModules,lockWires} from './smart-lock-config.js';
import {lockProgress,connectLock,calculateSmartLock,lockEvent,advanceSmartLock,isCorrectLockWire,canRemoveLockWire} from './smart-lock-engine.js';
const full=()=>({...createSmartLock(),modules:lockModules.map(m=>({id:m.id,pos:[...m.pos],rotation:0})),wires:lockWires.map(w=>[...w])});
const event=(d,e)=>lockEvent(d,e,calculateSmartLock(d,true));
const tick=(d,n,on=true)=>{for(let i=0;i<n;i++)d=advanceSmartLock(d,calculateSmartLock(d,on),on,.1);return d};
test('collection and real wires gate progress',()=>{let d=createSmartLock();assert.equal(lockProgress(d).complete,false);assert.equal(connectLock(d,...lockWires[0]).ok,false);d=full();d.wires=[];for(const w of lockWires){const r=connectLock(d,...w);assert.equal(r.correct,true);d=r.data}assert.equal(lockProgress(d).complete,true);assert.equal(connectLock(d,...lockWires[0]).ok,false)});
test('password, clear, denial and timed physical relock',()=>{let d=full();d=event(d,{type:'key',key:'9'});d=event(d,{type:'key',key:'*'});assert.equal(d.input,'');d=event(d,{type:'key',key:'#'});assert.equal(d.mode,'denied');d=tick(d,15);assert.equal(d.mode,'locked');for(const key of '1234#')d=event(d,{type:'key',key});assert.equal(d.mode,'unlocked');d=tick(d,5);assert.equal(d.angle,90);d=tick(d,45);assert.equal(d.mode,'locked');d=tick(d,5);assert.equal(d.angle,0)});
test('RFID requires exact UID and live reader wiring',()=>{let d=event(full(),{type:'card',uid:'0102030405'});assert.equal(d.mode,'denied');d=event(full(),{type:'card',uid:'01 02 03 04'});assert.equal(d.mode,'unlocked');d=full();d.wires=d.wires.filter(w=>!w.includes('rfid:3V3'));d=event(d,{type:'card',uid:'01020304'});assert.notEqual(d.mode,'unlocked');for(const key of '1234#')d=event(d,{type:'key',key});assert.equal(d.mode,'unlocked')});
test('servo needs signal and power; loss of power freezes mechanism',()=>{let d=full();d.wires=d.wires.filter(w=>!w.includes('servo:PWM'));d=event(d,{type:'card',uid:'01020304'});d=tick(d,5);assert.equal(d.angle,0);d=event(full(),{type:'card',uid:'01020304'});d=tick(d,3);const angle=d.angle;d=tick(d,10,false);assert.equal(d.angle,angle);assert.equal(d.mode,'off')});
test('wrong rails prevent authentication; short current is calculated',()=>{let d=full();d=connectLock(d,'power:5V','power:GND').data;const r=calculateSmartLock(d,true);assert.equal(r.smartLock.hazard,true);assert.equal(r.smartLock.board,false);assert.ok(r.current>1);assert.notEqual(lockEvent(d,{type:'card',uid:'01020304'},r).mode,'unlocked');assert.equal(lockProgress(d).complete,false)});
test('no supply gives no voltage, LCD needs I2C, servo load changes current',()=>{assert.equal(calculateSmartLock(createSmartLock(),true).terminalVoltage,0);let d=full();d.wires=d.wires.filter(w=>!w.includes('lcd:SDA'));assert.match(calculateSmartLock(d,true).smartLock.lcd[0],/확인/);d=full();const idle=calculateSmartLock(d,true).current;d=event(d,{type:'card',uid:'01020304'});assert.ok(calculateSmartLock(d,true).current>idle)});

import slots from './smart-lock-assets.json' with {type:'json'};
import {lockPinLocal} from './smart-lock-config.js';
test('linked GLB pins override placeholder coordinates for all nine model kinds',()=>{assert.equal(Object.values(slots).filter(Boolean).length,9);for(const m of lockModules){const slot=slots[m.kind];if(!slot)continue;assert.equal(m.placeholder,false);for(const pin of m.pins){assert.ok(slot.pins[pin],m.id+':'+pin);assert.deepEqual(lockPinLocal(m,pin),slot.pins[pin]);assert.ok(slot.pins[pin].every(Number.isFinite))}}});

test('door hinge opens only after unlocking and holds the bolt until the door closes',()=>{let d=full();assert.equal(event(d,{type:'door'}).doorOpen,false);d=event(d,{type:'card',uid:'01020304'});d=tick(d,5);d=event(d,{type:'door'});assert.equal(d.doorOpen,true);d=tick(d,65);assert.equal(d.doorAngle,82);assert.equal(d.mode,'unlocked');assert.equal(d.angle,90);d=event(d,{type:'door'});d=tick(d,15);assert.equal(d.doorAngle,0);assert.equal(d.mode,'locked');assert.equal(d.angle,0)});

test('smart lock wire flow follows DC loads and stops without power',()=>{
 const d=full(),r=calculateSmartLock(d,true),at=(a,b)=>r.wireStates[d.wires.findIndex(w=>w[0]===a&&w[1]===b)].i;
 assert.ok(r.current>0);assert.ok(Math.abs(at('power:5V','board:5V')-r.current)<1e-7);
 assert.ok(Math.abs(at('power:GND','board:GND')+r.current)<1e-7);
 assert.ok(Math.abs(at('servo:VCC','board:5V')+Math.abs(r.values.servo.i))<1e-7);
 assert.equal(at('servo:PWM','board:D6'),0);assert.equal(at('keypad:R1','board:A1'),0);
 assert.ok(calculateSmartLock(d,false).wireStates.every(w=>w.i===0));
 const bad=connectLock(d,'power:5V','board:GND').data,wrong=calculateSmartLock(bad,false);
 assert.equal(wrong.wireStates.at(-1).baseColor,'#a855f7');assert.ok(wrong.wireStates.every(w=>w.i===0));
});

test('successfully connected smart-lock wires cannot be removed, while erroneous wires can',()=>{
 let d=full();
 for(let i=0;i<d.wires.length;i++){
  assert.equal(isCorrectLockWire(d.wires[i]),true);
  assert.equal(canRemoveLockWire(d,i),false);
 }
 const badData=connectLock(d,'power:5V','power:GND').data;
 const badIndex=badData.wires.length-1;
 assert.equal(isCorrectLockWire(badData.wires[badIndex]),false);
 assert.equal(canRemoveLockWire(badData,badIndex),true);
 assert.equal(canRemoveLockWire(badData,0),false);
});
