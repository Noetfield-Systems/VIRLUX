import test from 'node:test';import assert from 'node:assert/strict';import {compare} from '../calculator.mjs';
test('comparison',()=>assert.deepEqual(compare(50000,2,0.5,20,10),{amount:50000,incumbent:1020,alternative:260,difference:760}));
test('more expensive alternative',()=>assert.equal(compare(1000,0.2,1).difference,-8));
test('invalid input',()=>{for(const a of [0,-1,NaN,Infinity])assert.throws(()=>compare(a,1,1));assert.throws(()=>compare(100,101,1));});
