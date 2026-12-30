import test from 'node:test';
import assert from 'node:assert/strict';
import {metrics,parseCalendar} from './github.mjs';

const days=Array.from({length:365},(_,i)=>({
  date:new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10),count:0
}));

test('30-day price, four-week change, volume and streaks use separate windows',()=>{
  const sample=days.map(d=>({...d}));
  for (const [daysAgo,n] of [[48,3],[29,5],[18,10],[10,11],[3,5],[2,9],[0,4]]) {
    sample.at(-1-daysAgo).count=n;
  }
  const m=metrics(sample);
  assert.equal(m.quote,'$13.20');
  assert.equal(m.annual,47);
  assert.equal(m.prior,8);
  assert.equal(m.change,450);
  assert.equal(m.current,1);
  assert.equal(m.longest,2);
  assert.equal(m.grid.length,182);
  assert.equal(m.candles.length,26);
  assert.equal(m.candles.at(-1).volume,18);
  assert.equal(m.candles.at(-1).close,44);
});

test('quiet accounts have no fictitious percentage increase',()=>{
  const m=metrics(days);
  assert.equal(m.change,null);
  assert.equal(m.quote,'$0.00');
  assert.equal(m.longest,0);
  assert.equal(m.current,0);
});

test('partial or invalid responses cannot replace the displayed charts',()=>{
  assert.throws(()=>parseCalendar('<html></html>'));
  assert.throws(()=>parseCalendar('<td data-date="2026-12-30" id="missing"></td>'));
});
