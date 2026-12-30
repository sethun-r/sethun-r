// Only the public contribution calendar and public, owner-created repos are used.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const owner = 'sethun-r';
const api = 'https://api.github.com';
const sample = process.env.PROFILE_FIXTURES;

async function request(url, file, html = false) {
  if (sample) {
    const raw = await readFile(join(sample, file), 'utf8');
    return html ? raw : JSON.parse(raw);
  }
  const headers = { 'User-Agent': owner + '-public-dashboard', 'Accept-Language': 'en-US' };
  if (process.env.GITHUB_TOKEN && new URL(url).origin === api) {
    headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  }
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error('GitHub returned ' + response.status + ' for ' + file);
  return html ? response.text() : response.json();
}

// Match cells with their tooltips by ID. GitHub lists the days by weekday.
export function parseCalendar(html) {
  const tips = new Map();
  for (const [,id,value] of html.matchAll(/<tool-tip\b[^>]*?for="(contribution-day-[^"]+)"[^>]*>\s*(No|[0-9,]+) contributions? on/gi)) {
    tips.set(id, Number(value.replaceAll(',', '')) || 0);
  }
  const days = [];
  for (const [cell] of html.matchAll(/<td\b[^>]*\bdata-date="\d{4}-\d{2}-\d{2}"[^>]*>/g)) {
    const date = cell.match(/data-date="([^"]+)"/)[1];
    const count = tips.get(cell.match(/\bid="([^"]+)"/)?.[1]);
    assert(Number.isInteger(count), 'Incomplete public contribution data for ' + date);
    days.push({date, count});
  }
  days.sort((a,b) => a.date.localeCompare(b.date));
  assert(days.length >= 365 && days.length <= 373, 'Unexpected calendar size');
  for (let i = 1; i < days.length; i++) {
    assert.equal(Date.parse(days[i].date) - Date.parse(days[i-1].date), 86400000);
  }
  const headline = html.match(/([0-9,]+)\s+contributions?\s+in the last year/i);
  if (headline) assert.equal(days.reduce((s,d) => s + d.count, 0), Number(headline[1].replaceAll(',', '')));
  return days;
}

export async function loadProfile() {
  const [user,calendar,list] = await Promise.all([
    request(api + '/users/' + owner, 'user'),
    request('https://github.com/users/' + owner + '/contributions', 'activity', true),
    request(api + '/users/' + owner + '/repos?type=owner&per_page=100', 'repos')
  ]);
  assert.equal(user.login, owner);
  for (let page = 2; list.length < user.public_repos; page++) {
    const more = await request(api + '/users/' + owner + '/repos?type=owner&per_page=100&page=' + page, 'repos' + page);
    if (!more.length) break;
    list.push(...more);
  }
  const repos = list.filter(r => !r.private && r.owner.login === owner);
  const originals = repos.filter(r => !r.fork && r.name !== owner);
  const langs = new Map();
  for (const repo of originals) {
    const bytes = await request(api + '/repos/' + owner + '/' + encodeURIComponent(repo.name) + '/languages', repo.name);
    for (const [language,n] of Object.entries(bytes)) langs.set(language,(langs.get(language) || 0) + n);
  }
  const total = [...langs.values()].reduce((a,b)=>a+b,0);
  assert(total > 0, 'Missing GitHub language stats');
  const projects = ['Minazuki','dualsync','sethun-r.github.io'].map(name => originals.find(r=>r.name===name)).filter(Boolean);
  assert(projects.length > 0, 'No featured repositories found');
  return {
    days:parseCalendar(calendar), projects, joined:user.created_at, following:user.following, followers:user.followers, repositories:repos.length,
    stars:repos.reduce((s,repo)=>s+repo.stargazers_count,0),
    languages:[...langs.entries()].sort((a,b)=>b[1]-a[1]).slice(0,5).map(([name,n])=>({name,share:n/total}))
  };
}

// Calendar months, so the reported uptime changes on a monthly anniversary.
export function uptime(joined, date) {
  const start=new Date(joined), end=new Date(date);
  const years=end.getUTCFullYear()-start.getUTCFullYear();
  const lastDay=new Date(Date.UTC(end.getUTCFullYear(),end.getUTCMonth()+1,0)).getUTCDate();
  const birthday=Math.min(start.getUTCDate(),lastDay);
  const total=12*years+end.getUTCMonth()-start.getUTCMonth()-(end.getUTCDate()<birthday?1:0);
  const y=Math.floor(total/12), m=total%12;
  return [y && y+' year'+(y===1?'':'s'),m && m+' month'+(m===1?'':'s')].filter(Boolean).join(', ') || 'Under a month';
}

export function metrics(days) {
  const values=days.map(d=>d.count);
  let current=0,longest=0,annual=0,active=0;
  for (const n of values) {
    current=n?current+1:0;
    longest=Math.max(longest,current);
    annual+=n;
    if(n) active++;
  }
  const date=days.at(-1).date;
  const gap=6-new Date(date).getUTCDay();
  return {date,current,longest,annual,active,grid:values.slice(-(26*7-gap)).concat(Array(gap).fill(null))};
}
