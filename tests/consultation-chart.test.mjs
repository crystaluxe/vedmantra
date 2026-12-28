import test from 'node:test';
import assert from 'node:assert/strict';
import {birthplace,birthChart,readChart} from '../src/lib/consultation-chart.mjs';
const intake={name:'Private Name',date:'1999-03-28',time:'12:30',place:'New Delhi, India'};
test('D1 message round trips without birth details and fits mobile staffSend',()=>{
  const chart=birthChart(intake,birthplace(intake.place));
  assert.match(chart.summary,/Mithun.*Singh/);
  assert.equal(chart.rows.length,12);
  assert.equal(chart.rows.flatMap(r=>r.planets).length,9);
  assert.ok(chart.body.length<1500);
  for(const value of Object.values(intake))assert.ok(!chart.body.includes(value));
  assert.deepEqual(readChart(chart.body),chart);
  assert.equal(readChart(chart.body.replace('Mars','Moon')),null);
  assert.equal(readChart('normal reply'),null);
});
test('unresolved locations and invalid details never produce a guessed chart',()=>{
  for(const p of ['Delhi, Canada','London','Mumbai, Punjab',''])assert.equal(birthplace(p),null);
  assert.equal(birthChart(intake,null),null);
  assert.equal(birthChart({...intake,date:'2001-02-29'},birthplace('Bombay')),null);
  assert.equal(birthChart(intake,{latitude:'',longitude:10,offset:0}),null);
  assert.ok(birthChart(intake,{latitude:51.5,longitude:-0.1,offset:1}));
  assert.deepEqual(birthplace('Bangalore, Karnataka, India'),birthplace('Bengaluru'));
});
