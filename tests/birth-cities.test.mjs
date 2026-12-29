import test from 'node:test';
import assert from 'node:assert/strict';
import {matches,resolveCity} from '../src/lib/birth-cities.mjs';
import {birthChart} from '../src/lib/consultation-chart.mjs';

test('resolve captured Indian city and state without asking for coordinates',()=>{
  for(const place of ['Raigarh','Raipur CG','Raipur, Chhattisgarh, India','Noida UP','Gurgaon','Bangalore','New Delhi, India','Bhilai','Durg']){
    const loc=resolveCity(place);
    assert.equal(loc?.offset,5.5,place);
    assert.equal(birthChart({date:'1998-03-23',time:'18:00'},loc)?.rows.length,12);
  }
  assert.equal(resolveCity('Raipur CG').state,'chhattisgarh');
  assert.equal(resolveCity('Gurgaon').name,'gurugram');
});
test('ambiguous, unknown or contradictory locations never auto-select',()=>{
  for(const place of ['Raipur','Delhi, Canada','Mumbai, Punjab','London','',null,'Bilaspur'])assert.equal(resolveCity(place),null,place);
  assert.ok(matches('Raipur').length>1);
  assert.ok(matches('Raig',true).some(c=>c.name==='raigarh'));
});
