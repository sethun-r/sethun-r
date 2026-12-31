import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// The text version is also the source of the four white panels.
function parseBio(markdown) {
  const section = markdown.match(/<summary>Read my bio as text<\/summary>([\s\S]*?)<\/details>/);
  assert(section, 'Missing the bio in README.md');
  const plain = line => line.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/(\*\*|<br>|^[>#\- ]+|\p{Extended_Pictographic}|\uFE0F|\u200D)/gu, '').trim();
  const parts = section[1].trim().split(/^### /m).map(part => part.trim().split(/\n+/));
  const [[hello], [who, ...paragraphs], [focus, ...goals], [tools, ...rows], [notes, ...facts]] = parts;
  const entries = rows.filter(s => s.startsWith('|')).slice(2)
    .map(s => s.split('|').slice(1,-1).map(plain));
  const [interestLabel, ...interests] = rows.at(-1).split('·').map(plain);
  entries.push([interestLabel, interests]);
  const motto = facts.splice(-2).map(plain);
  return {
    hello:plain(hello), titles:[who, focus, tools, notes].map(plain), paragraphs:paragraphs.map(plain),
    goals:goals.map(plain), entries, facts:facts.map(plain), motto
  };
}

// A conservative measure for the system sans-serif stack. Break only at spaces.
function wrap(str, width, size, bold=false) {
  const em = ch => {
    if ("ilI.,!’' :|".includes(ch)) return .28;
    if ("ftjr()".includes(ch)) return .36;
    if ("mwMW@".includes(ch)) return .86;
    if (/[A-Z&]/.test(ch)) return .7;
    return .55;
  };
  const measure = word => [...word].reduce((n,c) => n + em(c),0);
  const limit = width/size/(bold?1.155:1.035);
  // Keep names and short phrases together across line breaks.
  const phrases=/Sri Lanka|ethical hacking|vulnerability research|network security|penetration testing|system internals|Cyber Security(?: degree)?|from scratch|local AI|so I built DualSync|it can|chaotic by design|actually work/gi;
  const groups=str.replace(phrases,p=>p.replaceAll(' ','\u00a0')).split(/ +/)
    .map(group=>group.replaceAll('\u00a0',' '));
  // Balance short blocks and avoid orphan words in the last line.
  const lines=[];
  const n=groups.length, cost=Array(n+1).fill(Infinity), next=Array(n);
  cost[n]=0;
  for(let i=n-1;i>=0;i--) {
    let length=0;
    for(let j=i;j<n;j++) {
      length+=measure(groups[j])+(j>i ? .28 : 0);
      if(length>limit && j!==i) break;
      const ragged=limit-length;
      const penalty=/^(and|an|a|the|to|or|with|of|how|so|I)$/i.test(groups[j])?20:0;
      const score=cost[j+1]+limit*limit+ragged*ragged+penalty;
      if(score<cost[i]) {cost[i]=score;next[i]=j+1}
    }
  }
  for(let i=0;i<n;i=next[i]) lines.push(groups.slice(i,next[i]).join(' '));
  return lines;
}

// Small, single-colour line drawings on a 24px grid.
const paths = {
  hand: 'M8 12V4.6a1.5 1.5 0 013 0v6.6-8a1.5 1.5 0 013 0v8-6.4a1.5 1.5 0 013 0v7.7-4.3a1.5 1.5 0 013 0v6a7.8 7.8 0 01-14.1 4.6l-4-5.7a1.65 1.65 0 012.5-2.1L8 14z M2 8q.2-4 4-6M22 18q-1 3-4 4',
  cap: 'M1.5 8 12 3l10.5 5L12 13 1.5 8ZM5 10v6q7 5 14 0v-6M22 8v8',
  search: 'M17.5 10A7.5 7.5 0 112.5 10a7.5 7.5 0 0115 0ZM15.5 15.5l6 6M7 10h6m-3-3v6',
  network:'M9 2h6v5H9zM2 17h6v5H2zM16 17h6v5h-6zM12 7v5m-7 5v-5h14v5',
  terminal:'M2 4h20v16H2zM6 9l3 3-3 3m6 0h5',
  chip:'M5 5h14v14H5ZM9 9h6v6H9ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  wrench:'M21 6a6 6 0 01-7.6 7.8l-7.7 7.7a2.25 2.25 0 01-3.2-3.2l7.7-7.7A6 6 0 0118 3l-4 4 3 3 4-4Z',
  shield:'M12 2 3.5 5v6c0 5 4 9 8.5 11 4.5-2 8.5-6 8.5-11V5ZM8.4 11.8l2.5 2.5 4.9-5',
  screen:'M2 4h20v13H2ZM8 21h8m-4-4v4',
  code:'m7 6-6 6 6 6m10-12 6 6-6 6M14 3l-4 18',
  box:'m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
  compass:'M22 12A10 10 0 112 12a10 10 0 0120 0ZM16.5 7.5 14 14l-6.5 2.5L10 10Z',
  bolt:'M7 3h10l5 9-5 9H7l-5-9ZM16 12a4 4 0 11-8 0 4 4 0 018 0Z',
  bulb:'M9 16c0-3-4-3.4-4-8a7 7 0 0114 0c0 4.6-4 5-4 8ZM9 19h6m-5 3h4',
  ask:'M2 4h20v14H10l-6 4v-4H2ZM9.5 9a2.5 2.5 0 115 0c0 1.4-2.5 1.4-2.5 3m0 3v-.2',
  experiment:'M8 2h8M10 2v7l-7 11q-.8 2 1.5 2h15q2.3 0 1.5-2L14 9V2M7 14h10'
};
function orbitLogo(x,y,r,{ink,logo,round}) {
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
  return `<g transform="translate(${x} ${y}) scale(${r/340})" stroke="${ink}" stroke-width="2.6" fill="none">${lines.join('')}</g>`+logo(x,y,r*.24);
}

// Positions and spacing are in the SVG's unscaled viewBox.
function draw(w, bio, ui) {
  const { terminal, chrome, text, rect, ink, soft, edge } = ui;
  const small=w<600, x=small?20:31, end=w-x, inner=end-x;
  const regular=small?18:18.5, leading=small?25:26;
  const file={};
  const copy=(x,y,s,size=regular,color=ink,weight=400,anchor='start')=>
    text(x,y,s,size,color,weight,anchor,'ui');
  const icon=(name,cx,cy,size=24,angle=0,color=ink)=>
    '<path transform="translate('+cx+' '+cy+') rotate('+angle+') scale('+(size/24)+') translate(-12 -12)" '+
      'd="'+(paths[name]||paths.code)+'" fill="none" stroke="'+color+'" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>';
  function panel(i,cmd) {
    return [...chrome(w,cmd), copy(w/2,23,bio.titles[i],16,soft,600,'middle')];
  }
  function paragraph(arr,px,y,str,width,size,lineHeight,weight=400,color=ink) {
    const lines=wrap(str,width,size,weight>=600);
    for (const line of lines) {
      arr.push(copy(px,y,line,size,color,weight));
      y+=lineHeight;
    }
    return y;
  }

  // The right-hand emblem is the wireframe from the portfolio.
  const intro=panel(0,'whoami');
  // Reserve the same width before the three hands on every platform.
  intro.push(copy(x,130,bio.hello,36,ink,700)
    .replace('<text ', '<text textLength="126" lengthAdjust="spacingAndGlyphs" '));
  [ink,'#606065','#929197'].forEach((shade,i)=>
    intro.push(icon('hand',x+149+i*32,117,28,-19+i*9,shade)));
  const available=small?inner:inner-246;
  let y=paragraph(intro,x,168,bio.paragraphs[0],available,small?19.5:20.5,28,650);
  y+=9;
  for (const p of bio.paragraphs.slice(1,-1)) {
    y=paragraph(intro,x,y,p,available,regular,leading,400,soft)+12;
  }
  const accentY=y;
  y=paragraph(intro,x+16,y,bio.paragraphs.at(-1),available-16,regular,leading,650);
  intro.push(rect(x,accentY-16,3,y-accentY-leading+20,ink,1.5));
  intro.push(small?orbitLogo(end-47,93,47,ui):orbitLogo(end-103,(y+35)/2,109,ui));
  file.whoami=terminal(w,y+10,bio.titles[0],intro);

  const focus=panel(1,'cat focus.txt');
  const topics=['cap','search','network','terminal','chip','wrench'];
  const columns=small?1:2, gap=small?0:38, columnWidth=(inner-gap)/columns;
  y=94;
  for(let i=0;i<bio.goals.length;i+=columns) {
    if(i) focus.push(rect(x,y,inner,1,edge));
    const row=bio.goals.slice(i,i+columns).map(s=>wrap(s,columnWidth-42,regular));
    const h=Math.max(...row.map(a=>a.length))*leading+(small?22:30);
    row.forEach((lines,j)=>{
      const left=x+j*(columnWidth+gap);
      focus.push(icon(topics[i+j],left+14,y+h/2,25));
      const baseline=y+(h-(lines.length-1)*leading)/2+6;
      lines.forEach((line,n)=>focus.push(copy(left+40,baseline+n*leading,line)));
    });
    y+=h;
  }
  if(!small) focus.push(rect(w/2,94,1,y-94,edge));
  file.focus=terminal(w,y+16,bio.titles[1],focus);

  const tools=panel(2,'cat tools.conf');
  const symbols=['shield','screen','code','box','compass'];
  y=93;
  bio.entries.forEach(([label,value],i)=>{
    if (i) tools.push(rect(x,y,inner,1,edge));
    const labelX=x+38, valueX=small?labelX:x+261;
    const lines=Array.isArray(value)
      ? [value.slice(0,2),value.slice(2)].filter(group=>group.length)
        .flatMap(group=>wrap(group.join(' · '),end-valueX,regular))
      : wrap(value,end-valueX,regular);
    const h=(small?54:30)+leading*lines.length;
    const labelY=small?y+28:y+h/2+6;
    tools.push(icon(symbols[i],x+12,labelY-6,22),text(labelX,labelY,label,16,ink,650));
    const valueY=small?labelY+26:y+(h-(lines.length-1)*leading)/2+6;
    lines.forEach((line,j)=>tools.push(copy(valueX,valueY+j*leading,line,regular,soft)));
    y+=h;
  });
  file.tools=terminal(w,y+12,bio.titles[2],tools);

  const notes=panel(3,'cat notes.txt');
  const icons=['bolt','bulb','ask','experiment'];
  y=117;
  bio.facts.forEach((fact,i)=>{
    notes.push(icon(icons[i],x+12,y-6,22));
    y=paragraph(notes,x+39,y,fact,inner-39,regular,leading)+16;
  });
  notes.push(rect(x,y-8,inner,1,edge));
  notes.push(text(x,y+25,bio.motto[0],16,soft,600));
  y=paragraph(notes,x,y+58,bio.motto[1],inner,small?21:23,29,700);
  file.notes=terminal(w,y+6,bio.titles[3],notes);
  return file;
}

export async function renderBio(dir,ui) {
  const bio=parseBio(await readFile(new URL('../README.md',dir),'utf8'));
  for (const width of [900,450]) {
    const suffix=width===450?'-small.svg':'.svg';
    for (const [name,content] of Object.entries(draw(width,bio,ui))) {
      await writeFile(new URL(name+suffix,dir),content);
    }
  }
}
