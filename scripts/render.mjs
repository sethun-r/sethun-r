import { writeFile, mkdir } from 'node:fs/promises';
import { loadProfile, metrics } from './github.mjs';

const profile = await loadProfile();
const stats = metrics(profile.days);
const mark = '<path fill="#2d2d2e" d="M279 979 756 384 Q778 355 740 355 H506 Q472 355 492 387 L812 857 C840 901 812 945 769 945 H495 C449 945 426 902 457 862 L912 282 H971 L506 874 Q486 904 519 904 H751 Q785 904 766 872 L446 397 C418 354 450 313 491 313 H758 C804 313 831 354 801 391 L337 979 Z"/>';
const green = '#12724c', red = '#b73e43';
const ink = '#262527', soft = '#56545a', page = '#faf9fb', edge = '#d9d8dc';
const grays = ['#262527','#454448','#606065','#78777e','#929197'];
const names = {'Minazuki':'MINAZ','dualsync':'DUALS','sethun-r.github.io':'SETHU'};
const round = v => Math.round(v*10)/10;
const esc = t => String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const fmt = n => n.toLocaleString('en-US');
const text = (x,y,str,size=16,fill=ink,weight=400,anchor='start',cls='') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" class="${cls}">${esc(str)}</text>`;
const rect = (x,y,w,h,color,r=0,attrs='') =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${color}" rx="${r}" ${attrs}/>`;
function logo(x,y,r) {
  return `<g transform="translate(${x} ${y}) scale(${r/350}) translate(-625 -630)">${mark}</g>`;
}
function orbitLogo(x,y,r) {
  // Use the same wireframe as the portfolio, with fewer lines for the small mark.
  const {sin,cos,PI}=Math;
  const count=r<60?56:76;
  const lines=Array.from({length:count},(_,i)=>{
    const a=i*2*PI/count;
    const t=round((a+PI*.5+.43*sin(3*a-.6))*180/PI);
    const d=224+9*sin(3*a-.5);
    const rx=round(112+14*cos(3*a+1.8)), ry=round(68+23*sin(3*a-.9));
    return `<ellipse rx="${rx}" ry="${ry}" transform="translate(${round(d*cos(a))} ${round(d*sin(a))}) rotate(${t})"/>`;
  });
  return `<g transform="translate(${x} ${y}) scale(${r/340})" stroke="${ink}" stroke-width="2.3" fill="none">${lines.join('')}</g>`+logo(x,y,r*.24);
}
function langIcon(language,x,y,w=24) {
  const symbols={'C#':'C#',Rust:'R',JavaScript:'JS',HTML:'5',CSS:'3',Python:'Py','Objective-C':'C',PowerShell:'>_'};
  const badge = language === 'HTML' || language === 'CSS'
    ? `<path transform="translate(${x} ${y}) scale(${w/24})" d="M1 1h22l-2 20-9 3-9-3Z" fill="${ink}"/>`
    : rect(x,y,w,w,ink,6);
  return badge +
    text(x+w/2,y+w*.705,symbols[language] || language.slice(0,1),w*.55,page,700,'middle','icon');
}

function image(width,height,title,body,extraCSS='') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
text {font-family:Gotham,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif}
.mono,.label {font-family:ui-monospace,"SFMono-Regular",Consolas,"Liberation Mono",monospace}
.label {letter-spacing:1.8px}
.heavy {letter-spacing:-.055em;stroke:${ink};stroke-width:.55px}
.icon {letter-spacing:-.5px}
${extraCSS}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${body}
</svg>\n`;
}

function panel(w,h,title,body) {
  const pad=w<700?20:32;
  return image(w,h,title, [
    rect(1,1,w-2,h-2,page,18,`stroke="${edge}" stroke-width="1.25"`),
    `<path d="M${pad} 39l10-14m-4 14 10-14" fill="none" stroke="${ink}" stroke-width="2"/>`,
    text(pad+28,38,title,14,ink,600,'start','label'),
    rect(1,59,w-2,1,edge),
    body
  ].join('\n'));
}

function tape(w,y) {
  const positions = [0,225,465];
  const row = profile.holdings.map((r,i) => {
    const x = positions[i]+12;
    const label = r.name.toUpperCase();
    const starsX=x+34+label.length*10.6+10;
    return langIcon(r.language||'HTML',x,y+12,20)
      + text(x+29,y+28,label,16,ink,700,'start','mono')
      + text(starsX,y+28,'★ '+fmt(r.stargazers_count),16,ink,600)
      + text(starsX+46,y+28,'∕',16,soft,400);
  }).join('');
  const strip = '#eeedf0';
  const fade = `<defs><linearGradient id="fade"><stop stop-color="${strip}"/><stop offset="1" stop-color="${strip}" stop-opacity="0"/></linearGradient></defs>`;
  const cap = rect(1,y,24,44,'url(#fade)');
  return rect(1.6,y,w-3.2,44,strip) + `<g class="tape">${[0,795,1590].map(n=>`<g transform="translate(${n} 0)">${row}</g>`).join('')}</g>`
    + fade + cap + `<g transform="translate(${w} 0) scale(-1 1)">${cap}</g>`;
}

function ticker(w) {
  const compact=w<700, pad=compact?18:26;
  const top=compact?107:116, base=compact?264:356;
  const volume=compact?37:59, foot=base+volume+35;
  const height=foot+81;
  const parts=[rect(1,1,w-2,height-2,page,18,`stroke="${edge}" stroke-width="1.25"`)];
  const down=stats.change<0;
  const comparison=stats.change===null ? (stats.last>0?'NEW':'FLAT') :
    (down?'▼ ':stats.change>0?'▲ ':'') + Math.abs(stats.change).toLocaleString('en-US',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
  const titleX=pad+(compact?54:68);
  parts.push(logo(pad+(compact?20:25),compact?47:54,compact?19:24),
    text(titleX,compact?42:55,'$SETHU',compact?26:34,ink,900,'start','heavy'),
    text(titleX,compact?66:82,compact?'Sethun.R · 30 days':'Sethun.R  ·  GitHub  ·  30-day contribution price',compact?15:16,soft),
    text(w-pad,compact?43:56,stats.quote,compact?28:36,ink,900,'end','heavy'),
    text(w-pad,compact?67:82,comparison+'  ·  4 wks',compact?13:15,down?red:green,600,'end','mono'));
  if(!compact) {
    parts.push(rect(244,26,144,28,ink,14),
      text(316,45,'SECTOR · '+profile.languages[0].name,13,page,600,'middle','mono'));
  }
  const stride=(w-pad*2)/26;
  const peak=Math.max(1,...stats.candles.map(c=>Math.max(c.close,c.open)));
  const maxVol=Math.max(1,...stats.candles.map(c=>c.volume));
  for(let i=0;i<=4;i++) parts.push(rect(pad,top+i*(base-top)/4,w-2*pad,1,edge));
  stats.candles.forEach(({open,close,volume:vol},i)=>{
    const x=pad+stride*(i+.18), width=stride*.64;
    const hi=base-(base-top)*Math.max(open,close)/peak;
    const tall=Math.max(2,(base-top)*Math.abs(close-open)/peak);
    const vh=volume*vol/maxVol;
    parts.push(`<g><title>${esc('Week ending '+profile.days.at(-1-(25-i)*7).date+' · '+close+' contributions in 30 days · '+vol+' this week')}</title>`+
      rect(x,open===close?hi-1:hi,width,tall,open===close?soft:open<close?'#18845c':red,1.25)+
      (vh?rect(x,base+volume+12-vh,width,vh,'#a5a4aa',1.5):'')+'</g>');
  });
  parts.push(text(pad,foot+4,compact?'Weekly volume':'Contributions per week  ·  26 weeks',compact?13:14,soft,400,'start','mono'),
    text(w-pad,foot+4,stats.date,compact?13:14,soft,400,'end','mono'),tape(w,foot+24));
  return image(w,height,`Sethun.R, ${stats.last} contributions in 30 days, ${stats.quote} simulated price. ${comparison} over four weeks.`,parts.join('\n'),
    '.tape{animation:scroll 32s linear infinite}@keyframes scroll{to{transform:translateX(-795px)}}');
}

function company(w) {
  const small=w<700, x=small?20:32, h=small?230:220;
  const facts=`${profile.followers} followers  ·  ${profile.repositories} repositories  ·  ${profile.stars} stars`;
  return panel(w,h,'COMPANY PROFILE',[
    text(x,small?106:104,'Sethun.R',small?29:33,ink,900,'start','heavy'),
    text(x,small?136:142,small?'Veni ~ Vidi ~ Vici':'Veni ~ Vidi ~ Vici. Building desktop apps in Rust and C#.',small?17:18,soft),
    small?text(x,164,'Desktop apps in Rust and C#.',16,soft):'',
    text(x,h-28,facts,small?14:16,soft,500,'start','mono'),
    orbitLogo(w-(small?76:116),small?125:141,small?56:76)
  ].join('\n'));
}

function holdings(w) {
  const small=w<700, x=small?20:32;
  const rows=profile.holdings.map((r,i)=>{
    const y=102+i*49;
    const active=!r.archived && Date.parse(stats.date)-Date.parse(r.pushed_at)<90*86400000;
    return [
      i?rect(x,y-31,w-2*x,1,edge):'',
      text(x,y,names[r.name],small?15:17,ink,700,'start','mono'),
      langIcon(r.language||'HTML',x+(small?65:94),y-17,22),
      text(x+(small?95:130),y,r.name,small?15:18,ink,500),
      small?'':text(w-237,y,fmt(r.forks_count)+' '+(r.forks_count===1?'fork':'forks'),15,soft,500,'end','mono'),
      text(w-(small?112:156),y,'★ '+fmt(r.stargazers_count),small?16:18,ink,700,'end'),
      text(w-x,y,r.archived?'archived':active?'● active':'○ quiet',small?14:16,active?ink:soft,500,'end','mono')
    ].join('');
  });
  return panel(w,91+rows.length*49,'HOLDINGS',rows.join('\n'));
}

function allocation(w) {
  const small=w<700, pad=small?20:32, start=small?154:225;
  const length=w-start-pad-(small?62:83);
  const rows=profile.languages.map(({name,share},i)=>{
    const y=103+i*42;
    return [
      langIcon(name,pad,y-18),
      text(pad+35,y,name,small?15:18,ink,600),
      rect(start,y-13,length,15,'#e6e5e8',7.5),
      rect(start,y-13,Math.max(2,length*share/profile.languages[0].share),15,grays[i],7.5),
      text(w-pad,y,Math.round(share*100)+'%',small?16:17,soft,500,'end','mono')
    ].join('');
  });
  return panel(w,98+42*rows.length,'SECTOR ALLOCATION',rows.join('\n'));
}

function volume(w) {
  const small=w<700, x=small?20:32, pitch=small?15.8:18, y=85;
  const cells=stats.grid.map((n,i)=>{
    if(n===null)return '';
    const color=n===0?'#e6e5e8':n<=2?'#aaa9af':n<=4?'#828187':n<=7?'#57565b':ink;
    return rect(x+Math.floor(i/7)*pitch,y+(i%7)*pitch,pitch-3,pitch-3,color,2.6);
  }).join('\n');
  const metrics=[['STREAK',stats.current],['BEST RUN',stats.longest],['LAST YEAR',stats.annual]];
  const labels=metrics.map(([label,n],i)=>{
    const lx=small?x+i*141:562, ly=small?230:94+i*53;
    const value=i<2?n+(n===1?' day':' days'):fmt(n);
    return text(lx,ly,label,small?12:13,soft,600,'start','label')+
      text(lx,ly+26,value,small?21:23,ink,800,'start','heavy');
  }).join('\n');
  return panel(w,small?282:249,'VOLUME · 26 WEEKS',cells+'\n'+labels);
}

const dir=new URL('../cards/', import.meta.url);
await mkdir(dir,{recursive:true});
for (const w of [900,450]) {
  for (const draw of [ticker,company,holdings,allocation,volume]) {
    const file=draw.name+(w===450?'-small':'')+'.svg';
    await writeFile(new URL(file,dir),draw(w));
  }
}
console.log('Contribution cards updated for '+stats.date+' ('+stats.last+' in the trailing 30 days).');
