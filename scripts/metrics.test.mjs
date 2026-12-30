import test from 'node:test';
import assert from 'node:assert/strict';
import {metrics,uptime,parseCalendar} from './github.mjs';

const days=Array.from({length:365},(_,i)=>({
  date:new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10),count:0
}));

test('profile stats count days separately from contributions',()=>{
  const sample=days.map(d=>({...d}));
  for (const [daysAgo,n] of [[295,3],[29,5],[18,10],[10,11],[3,5],[2,9],[0,4]]) {
    sample.at(-1-daysAgo).count=n;
  }
  const m=metrics(sample);
  assert.equal(m.annual,47);
  assert.equal(m.active,7);
  assert.equal(m.current,1);
  assert.equal(m.longest,2);
  assert.equal(m.grid.length,182);
  assert.deepEqual(m.grid.slice(-3),[4,null,null]);
  assert.equal(metrics(days).longest,0);
  assert.equal(metrics(days).current,0);
});

test('uptime handles partial months and leap days',()=>{
  assert.equal(uptime('2025-08-05T03:06:40Z','2026-12-30'),'1 year, 4 months');
  assert.equal(uptime('2024-02-29','2025-02-28'),'1 year');
  assert.equal(uptime('2026-10-15','2026-11-14'),'Under a month');
  assert.equal(uptime('2026-10-15','2026-11-15'),'1 month');
});

test('a partial calendar cannot replace the displayed profile',()=>{
  assert.throws(()=>parseCalendar('<html></html>'));
  assert.throws(()=>parseCalendar('<td data-date="2026-12-30" id="missing"></td>'));
});
