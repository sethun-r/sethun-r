import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { renderBio } from './bio.mjs';
import { loadProfile, metrics, uptime } from './github.mjs';

const profile=await loadProfile();
const stats=metrics(profile.days);
const monogram=(await readFile(new URL('./monogram.txt',import.meta.url),'utf8')).trimEnd().split('\n');
const mark = '<path fill="#2d2d2e" d="M279 979 756 384 Q778 355 740 355 H506 Q472 355 492 387 L812 857 C840 901 812 945 769 945 H495 C449 945 426 902 457 862 L912 282 H971 L506 874 Q486 904 519 904 H751 Q785 904 766 872 L446 397 C418 354 450 313 491 313 H758 C804 313 831 354 801 391 L337 979 Z"/>';
const ink = '#262527', soft = '#56545a', page = '#faf9fb', edge = '#d9d8dc';
const grays = ['#262527','#454448','#606065','#78777e','#929197'];
const round = v => Math.round(v*10)/10;
const esc = t => String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt = n => n.toLocaleString('en-US');
const text = (x,y,str,size=16,fill=ink,weight=400,anchor='start',cls='') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" text-anchor="${anchor}" class="${cls}">${esc(str)}</text>`;
const rect = (x,y,w,h,color,r=0,attrs='') =>
  `<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${color}" rx="${r}" ${attrs}/>`;
function logo(x,y,r) {
  return `<g transform="translate(${x} ${y}) scale(${r/350}) translate(-625 -630)">${mark}</g>`;
}
function langIcon(language,x,y,w=24) {
  const symbols={'C#':'C#',Rust:'R',JavaScript:'JS',HTML:'5',CSS:'3',Python:'Py','Objective-C':'C',PowerShell:'>_'};
  const badge = language === 'HTML' || language === 'CSS'
    ? `<path transform="translate(${x} ${y}) scale(${w/24})" d="M1 1h22l-2 20-9 3-9-3Z" fill="${ink}"/>`
    : rect(x,y,w,w,ink,6);
  return badge +
    text(x+w/2,y+w*.705,symbols[language] || language.slice(0,1),w*.55,page,700,'middle','icon');
}

const commandUser='sethun-r@github';
const descriptions={
  'Minazuki':'Live wallpapers for Windows and macOS',
  'dualsync':'Synced audio across two Windows laptops',
  'sethun-r.github.io':'My personal portfolio'
};
const shortDescriptions={
  'Minazuki':'Interactive live wallpapers',
  'dualsync':'Audio sync for Windows laptops',
  'sethun-r.github.io':'My personal portfolio'
};
function terminal(w,h,title,body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>
<style>
text{font-family:ui-monospace,SFMono-Regular,Consolas,"Liberation Mono","Courier New",monospace}
.ui,.icon{font-family:Gotham,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;letter-spacing:-.025em}
.prompt{letter-spacing:-.035em}
@media(prefers-reduced-motion:no-preference){.cursor{animation:blink 1.25s step-end infinite}@keyframes blink{0%,65%,100%{opacity:1}66%,99%{opacity:0}}}
</style>
${rect(1,1,w-2,h-2,page,16,`stroke="${edge}" stroke-width="1.5"`)}
${body.join('\n')}
</svg>\n`;
}

function prompt(x,y,command,login=false,cursor=false) {
  const prefix=login?commandUser+':~$':'$';
  const dx=(prefix.length+1)*9.65;
  const end=command?dx+command.length*10.25+7:dx;
  return text(x,y,prefix,17,soft,600,'start','prompt')
    +(command?text(x+dx,y,command,17,ink,700):'')
    +(cursor?rect(x+end,y-14,9,17,ink,1,'class="cursor"'):'');
}
function chrome(w,command) {
  const x=w<600?20:31;
  return [
    `<path d="M2 33V17Q2 2 17 2H${w-17}Q${w-2} 2 ${w-2} 17V33Z" fill="#efedf0"/>`,
    ...['#434247','#858489','#bcbac1'].map((c,i)=>`<circle cx="${x+17*i}" cy="17.5" r="5.25" fill="${c}"/>`),
    rect(2,33,w-4,1,edge),
    prompt(x,73,command,false,true)
  ];
}

// Monospaced type and dot leaders copy a terminal's key/value layout.
function row(x,right,y,key,value,size=16) {
  const s=String(value);
  const start=x+(key.length+1)*size*.606+9;
  const end=right-s.length*size*.606-9;
  const leader=end-start>8?
    `<path d="M${round(start)} ${y-3}H${round(end)}" stroke="#a4a2a9" stroke-width="1.6" stroke-linecap="round" stroke-dasharray=".2 6"/>`:'';
  return text(x,y,key+':',size,soft,500)+leader+text(right,y,s,size,ink,600,'end');
}
function group(x,right,y,name) {
  return text(x,y,name,16,ink,700)+
    rect(x+name.length*9.7+12,y-6,right-x-name.length*9.7-12,1,'#aaa8ae');
}

function glyphs(cx,cy,side) {
  const lines=monogram.map((row,i)=>{
    const skipped=row.length-row.trimStart().length;
    const str=row.trimStart();
    const len=round(str.length*6.0);
    return `<text x="${skipped*6}" y="${i*10.4+8.4}" textLength="${len}" lengthAdjust="spacingAndGlyphs">${esc(str)}</text>`;
  });
  return `<g transform="translate(${cx} ${cy}) scale(${side/312}) translate(-156 -156)" font-size="10" font-weight="700" fill="${ink}">${lines.join('\n')}</g>`;
}

function neofetch(w) {
  const small=w<600, pad=small?20:30, end=w-pad, left=small?pad:389;
  const top=small?242:93;
  const size=small?14.8:16;
  const langs=profile.languages.slice(0,4).map(l=>l.name).join(', ');
  const fields=[
    ['Name','Sethun.R'],
    ['Role','Cyber Security undergraduate'],
    ['Location','Sri Lanka'],
    ['Uptime',uptime(profile.joined,stats.date)+' on GitHub'],
    ['Languages',langs]
  ];
  const aboutY=top+44+fields.length*24;
  const contactY=aboutY+67;
  const statsY=contactY+92;
  const height=statsY+177;
  const pairs=[
    ['Repos',profile.repositories,'Stars',profile.stars],
    ['Followers',profile.followers,'Following',profile.following],
    ['Contributions',stats.annual,'Active days',stats.active],
    ['Streak',stats.current+'d','Best streak',stats.longest+'d']
  ];
  const mid=(left+end)/2;
  const body=[
    prompt(pad,42,'neofetch',true),
    logo(end-12,35,12),
    glyphs(small?w/2:192,small?136:height/2,small?150:286),
    group(left,end,top,commandUser),
    ...fields.map(([key,v],i)=>row(left,end,top+27+i*24,key,v,size)),
    group(left,end,aboutY,'About'),
    text(left,aboutY+26,'Veni ~ Vidi ~ Vici',size,ink,500),
    group(left,end,contactY,'Contact'),
    row(left,end,contactY+27,'GitHub','github.com/sethun-r',size),
    row(left,end,contactY+51,'Portfolio','sethun-r.github.io',size),
    group(left,end,statsY,'GitHub Stats'),
    rect(mid,statsY+13,1,94,edge),
    ...pairs.map(([k1,v1,k2,v2],i)=>{
      const y=statsY+28+i*24;
      return row(left,mid-13,y,k1,v1,size)+row(mid+13,end,y,k2,v2,size);
    }),
    prompt(pad,height-28,'',true,true),
    text(end,height-28,stats.date,13,soft,400,'end')
  ];
  return terminal(w,height,'Sethun.R · Neofetch · GitHub profile and stats',body);
}

function projects(w) {
  const small=w<600, pad=small?20:31, end=w-pad;
  const rows=profile.projects.map((r,i)=>{
    const y=small?113+i*70:123+i*49;
    const nameX=pad+(small?80:100);
    return [
      i?rect(pad,y-(small?30:31),end-pad,1,edge):'',
      text(pad,y,'drwx',small?13:15,soft,400),
      langIcon(r.language||'HTML',nameX-30,y-17,21),
      text(nameX,y,r.name+'/',small?15:16,ink,700),
      text(small?nameX:357,small?y+22:y,(small?shortDescriptions:descriptions)[r.name],small?14:16,soft,400,'start','ui'),
      text(end,y,'★ '+fmt(r.stargazers_count),16,ink,600,'end','ui')
    ].join('');
  });
  return terminal(w,(small?94:108)+rows.length*(small?70:49),'Selected public projects',[...chrome(w,'ls ~/projects'),...rows]);
}

function languages(w) {
  const small=w<600, x=small?20:31, start=small?156:228;
  const length=w-start-x-(small?54:76);
  const rows=profile.languages.map(({name,share},i)=>{
    const y=121+i*41;
    return [
      langIcon(name,x,y-18,23),
      text(x+33,y,name,small?14.5:16,ink,600),
      rect(start,y-13,length,14,'#e5e4e8',7),
      rect(start,y-13,Math.max(2,length*share/profile.languages[0].share),14,grays[i],7),
      text(w-x,y,Math.round(share*100)+'%',small?15:16,soft,500,'end')
    ].join('');
  });
  return terminal(w,112+rows.length*41,'Top languages by share of code',[...chrome(w,'cat languages.txt'),...rows]);
}

function activity(w) {
  const small=w<600, x=small?20:31, pitch=small?15.8:18.6, y=102;
  const cells=stats.grid.map((n,i)=>{
    if(n===null)return '';
    const color=n===0?'#e6e5e8':n<=2?'#aaa9af':n<=4?'#828187':n<=7?'#57565b':ink;
    return rect(x+Math.floor(i/7)*pitch,y+(i%7)*pitch,pitch-3,pitch-3,color,2.85);
  });
  const values=[['STREAK',stats.current],['LONGEST',stats.longest],['PAST YEAR',stats.annual]];
  const labels=values.map(([label,n],i)=>{
    const lx=small?x+i*141:586, ly=small?247:112+i*54;
    const value=i<2?n+(n===1?' day':' days'):fmt(n);
    return text(lx,ly,label,small?12:13,soft,500)+text(lx,ly+25,value,small?21:23,ink,700,'start','ui');
  });
  return terminal(w,small?298:274,'26 weeks of GitHub contributions',[...chrome(w,'git log --since=26.weeks'),...cells,...labels]);
}

const dir=new URL('../cards/', import.meta.url);
await mkdir(dir,{recursive:true});
for (const width of [900,450]) {
  for (const draw of [neofetch,projects,languages,activity]) {
    const file=draw.name+(width===450?'-small':'')+'.svg';
    await writeFile(new URL(file,dir),draw(width));
  }
}
await renderBio(dir, { terminal, chrome, logo, text, rect, ink, soft, edge, round });
console.log('Neofetch profile updated for '+stats.date);
