'use strict';
// Schematy klawiszy i rysowanie z przekroju maszyny
function symbol(id) {
  let stroke = '#203846', y = '#f4bf48', s = '<path fill="#94a7b3" d="M4 5H57V18H4Z"/>';
  let insert =
      '<path fill="' + y + '" d="M36 21L50 35L46 45H34Z"/><circle fill="#fff" cx="41" cy="33" r="2"/>';
  let body = {
    setup:
        '<path fill="#94a7b3" d="M4 4H14V43H4ZM14 12H41V34H14"/><path d="M42 3V43M2 23H60"/><circle cx="42" cy="23" r="7" fill="' +
        y + '"/><path d="M42 12V34M31 23H53"/>',
    tech:
        '<path d="M6 7H20M13 7V22M27 21V7H39M27 14H36M57 7H46V14H57V21H46M8 36H53L45 30M53 36L45 42" stroke-width="3"/>',
    single: s + '<path d="M7 39L22 23H53M15 39H7V30" stroke-dasharray="4 3"/>' + insert,
    blank:
        '<path fill="#97aebb" d="M5 4H16V43H5ZM16 11H57V37H16Z"/><path d="M2 24H60" stroke-dasharray="5 3"/><path fill="' +
        y + '" d="M17 11H57V17H17Z"/>',
    turn: '<path fill="#90a5b1" d="M3 5H57V16H24L14 33H3Z"/><path fill="' + y +
        '" d="M24 16H57V33H14Z"/><path d="M21 22H57M18 28H57"/><path fill="#fff" d="M37 35H52V45H37Z"/>',
    groove: '<path fill="#9eb2bc" d="M4 5H57V25H40V13H25V25H4Z"/><path fill="' + y +
        '" d="M25 13H40V25H25Z"/><path d="M30 13V25M35 13V25"/><path fill="#fff" d="M26 30H39V45H26Z"/>',
    thread: s + '<path fill="' + y +
        '" d="M4 18L9 29L15 18L21 29L27 18L33 29L39 18L45 29L51 18L57 29V18Z"/><path fill="#fff" d="M32 44L39 29L47 44Z"/>',
    drill: '<path fill="#94a7b3" d="M4 4H28V17H14V31H28V43H4Z"/><path fill="' + y +
        '" d="M22 24L31 17H59V31H31Z"/><path d="M31 17L38 31M42 17L49 31M53 17L59 29"/>',
    icp: '<path d="M5 4V42H59M10 35H21Q31 35 31 25L47 9H57" stroke-width="3"/><g fill="' + y +
        '"><circle cx="11" cy="35" r="4"/><circle cx="31" cy="25" r="4"/><circle cx="47" cy="9" r="4"/></g>',
    din:
        '<path d="M14 3H40L49 12V45H14Z" fill="#ecf1f3"/><path d="M40 3V12H49M20 17H42M20 23H36M20 29H42M20 35H31"/>',
    face: '<path fill="#91a6b0" d="M5 5H36V36H5Z"/><path fill="' + y +
        '" d="M36 5H51V36H36Z"/><path d="M41 5V36M46 5V36"/>',
    chamfer:
        '<path d="M6 37H28L52 13V4M28 37H52V13" stroke-dasharray="4 3"/><path d="M28 37L52 13" stroke-width="4"/>',
    round: '<path d="M7 38H53V4" stroke-dasharray="4 3"/><path d="M7 38Q53 38 53 4" stroke-width="4"/>',
    under: '<path d="M8 39V13Q8 5 17 5H25L45 21H57" stroke-width="4"/>',
    arc: '<path d="M6 36A25 25 0 0 1 56 36M31 36L45 15"/><circle cx="31" cy="36" r="3" fill="' + y + '"/>',
  };
  return '<svg viewBox="0 0 62 48" fill="none" stroke="' + stroke +
      '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' + (body[id] || body.icp) +
      '</svg>';
}
function plot(canvas, opt) {
  if(opt.solid) return Solid.draw(canvas,opt);
  let ctx = canvas.getContext('2d'), w = canvas.clientWidth, h = canvas.clientHeight,
      scale = Math.min(2, window.devicePixelRatio || 1);
  const {m, geo, paths = [], tip, tool, detail, zoom = 1, dy = 0, dx = 0, cursor, sel} = opt;
  if (!w||!h) return;
  const key=geo||paths.length ? null : [w,h,scale,m.revision,tip?.z,tip?.r,tool?.type,tool?.w,
    tool?.r,tool?.a,tool?.b,opt.preview,opt.zone,zoom,dx,dy,cursor].join('/');
  if (key && canvas._plot?.m===m && canvas._plot.key===key) return canvas._plot.xy;
  canvas._solid=null;
  if (canvas.width!==Math.floor(w*scale)) canvas.width=w*scale;
  if (canvas.height!==Math.floor(h*scale)) canvas.height=h*scale;
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.clearRect(0,0,w,h);
  const profile = geo ? Geo.points(geo.segments, .003) : [];
  let half = !!geo, rz = m.x / 2, len = m.l, far = m.k;
  if (half) {
    rz = 8;
    let min = -8;
    far = 0;
    for (let p of profile.concat(geo.nodes.filter(Boolean))) {
      rz = Math.max(rz, p.r);
      min = Math.min(p.z, min);
      far = Math.max(far, p.z)
    }
    len = far - min;
  }
  let k = Math.min((w - 94) / len, (h - 92) / (rz * (half ? 1 : 2))) * zoom,
      cx = w / 2 + (len / 2 - far + dx) * k, cy = h / 2 + (half ? -rz / 2 * k : 0) + dy * k;
  let X = z => cx + z * k, Y = r => cy + r * k, P = (z, r) => [X(z), Y(r)];
  const line = (a, b, color, width = 1, dash = []) => {
    ctx.beginPath();
    ctx.setLineDash(dash);
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.setLineDash([])
  };
  const label = (s, x, y, color = '#94afc0', align = 'center', size = 12) => {
    ctx.fillStyle = color;
    ctx.font = 'bold ' + size + 'px monospace';
    ctx.textAlign = align;
    ctx.fillText(s, x, y)
  };
  let step = [.1, .2, .5, 1, 2, 5, 10, 20, 50, 100, 200, 500].find(v => v * k > 37) || 500;
  for (let j = Math.ceil(-cx / k / step); j <= (w - cx) / k / step; j++) {
    let x = X(j * step);
    line([x, 0], [x, h], '#203443');
    if (x > 18 && x < w - 12) label(+(j * step).toFixed(2), x, 16);
  }
  for (let j = Math.ceil(-cy / k / step); j <= (h - cy) / k / step; j++) {
    let y = Y(j * step);
    line([0, y], [w, y], '#203443');
    if (y > 26 && j >= 0 && y < h - 15) label(+(2 * j * step).toFixed(2), w - 6, y - 4, '#86a6b7', 'right');
  }
  function drawPath(path, color, width, dash = []) {
    ctx.beginPath();
    let lastR = Infinity, lastZ = Infinity;
    for (let i = 0; i < path.length; i++) {
      const r = path.radii ? path.radii[i] : path[i].r;
      const z = path.radii ? (path.start + path.step * i) * Lathe.H : path[i].z;
      if (Math.abs(lastR - r) * k > .32 || Math.abs(lastZ - z) * k > .32 || i === path.length - 1) {
        ctx.lineTo(...P(z, r));
        lastZ = z;
        lastR = r;
      }
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (!half) {
    let grad = ctx.createLinearGradient(0, Y(-rz), 0, Y(rz));
    for (let [v, c] of [[0, '#658398'], [.23, '#c2d6e0'], [.34, '#e1edf0'], [.55, '#adc4d0'],
             [.85, '#7899ad'], [1, '#57748c']])
      grad.addColorStop(v, c);
    ctx.beginPath();
    let gap = Math.max(1, Math.floor(.42 / k / Lathe.H)),
        lo = Math.max(0, Math.floor(Lathe.ix(-cx / k) - m.lo) - gap),
        hi = Math.min(m.n - 1, Math.ceil(Lathe.ix((w - cx) / k) - m.lo) + gap);
    let first = -1, last = -1;
    for (let j = lo; j <= hi; j += gap)
      if (m.out[j] > m.inside[j]) {
        if (first < 0) first = j;
        last = j
      }
    if (last >= 0) {
      while (last + 1 < m.n && m.out[last + 1] > m.inside[last + 1] && last < hi) last++;
      // Jedna linia dla poziomej powierzchni. Zachowaj oba końce każdego uskoku.
      function edge(arr,start,stop,increment,dir) {
        let old=NaN,previous=start;
        for(let j=start;increment>0?j<stop:j>stop;j+=increment) {
          const r=arr[j];
          if (r!==old) {
            if (j!==start && previous!==j-increment)
              ctx.lineTo(X((j-increment+m.lo)*Lathe.H),Y(dir*old));
            ctx.lineTo(X((j+m.lo)*Lathe.H),Y(dir*r));
            previous=j;
            old=r;
          }
        }
        ctx.lineTo(X((stop+m.lo)*Lathe.H),Y(dir*arr[stop]));
      }
      for (let d of [1, -1]) {
        ctx.beginPath();
        edge(m.out,first,last,gap,d);
        edge(m.inside,last,first,-gap,d);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = '#d3e6ee';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    if(m.slots?.length) {
      ctx.fillStyle='#101e2a';
      for(const s of m.slots) for(const d of [1,-1]) {
        ctx.fillRect(X(s.z),Y(d*s.lo),X(m.k)-X(s.z)+1,d*(s.hi-s.lo)*k);
      }
    }
    let jaw = X(m.chuck), base = X(m.k - m.l);
    for (let d of [1, -1]) {
      ctx.fillStyle = '#455a6b';
      ctx.fillRect(base - 21, Y(0), 21, (rz + 6) * d * k);
      ctx.fillStyle = '#8095a3';
      ctx.fillRect(base - 16, Y(d * rz), jaw - base + 16, 6 * d * k);
      ctx.fillStyle = '#516a7c';
      ctx.fillRect(base - 16, Y(d * (rz + 2)), jaw - base + 12, d * 3 * k);
      for (let x = base - 10; x < jaw - 5; x += 9)
        line([x, Y(d * (rz + 2))], [x - 3, Y(d * (rz + 5))], '#334e60', 1.5);
    }
    if (opt.zone != null) line([X(opt.zone), 0], [X(opt.zone), h], '#ee6969', 2, [5, 4]);
  }
  line([0, cy], [w, cy], '#69b1c8', 1, [10, 4, 2, 4]);
  line([cx, 21], [cx, h], '#60e3ed', 1, [5, 4]);
  label('Z →', w - 9, cy + 17, '#5ee3ec', 'right', 13);
  label('X ↓', cx + 6, h - 9, '#5ee3ec', 'left', 13);
  if (geo) {
    drawPath(profile, '#ffda51', 2.4);
    geo.nodes.forEach((p, i) => {
      if (!p) return;
      ctx.fillStyle = i === sel ? '#ff785f' : '#9ae8ed';
      let n = i === sel ? 10 : 5;
      ctx.fillRect(X(p.z) - n / 2, Y(p.r) - n / 2, n, n)
    });
    if (profile.length) {
      let p = profile.at(-1);
      ctx.fillStyle = '#ffda51';
      ctx.fillRect(X(p.z) - 4, Y(p.r) - 4, 8, 8);
      if (detail) {
        drawDimensions(ctx, geo, X, Y, w, h, line, label);
        const item=opt.drawing;
        if (item?.b!=null) {
          const t=item.thread;
          if (t) {
            line(P(t.z2,t.x/2-.61343*t.f),P(0,t.x/2-.61343*t.f),'#ff915f',2,[5,3]);
            label('M'+t.x+' × '+t.f+'   Z'+t.z2,w-10,17,'#ffb48c','right');
          }
          for (const edge of geo.segments) if (edge.c) {
            const mid=Geo.at(edge,.5);
            label('R'+ +edge.R.toFixed(3),X(mid.z),17,'#ffda51');
            line([X(mid.z),22],P(mid.z,mid.r),'#ffda51',1,[3,4]);
          }
          line([X(-item.l),h-15],[X(0),h-15],'#a2ebf5');
          for (const z of [-item.l,0]) line([X(z),h-20],[X(z),h-10],'#a2ebf5');
          label('L '+item.l+' mm',w/2,h-21,'#a2ebf5');
        }
      }
    }
  }
  for (let mv of paths) {
    if (mv.type === 'return') continue;
    let rapid = mv.type === 'rapid';
    drawPath(mv.path, rapid ? '#5eaada' : '#63f3ac', 1.35, rapid ? [5, 4] : []);
    if (opt.track && !rapid && mv.type === 'cut') {
      let b = Lathe.blade(mv.tool);
      for (let t of [0, .25, .5, .75, 1]) {
        let j = Math.floor(t * (b.length - 1)), p = mv.path;
        ctx.save();
        ctx.translate(j * Lathe.H * k, b[j] * k);
        drawPath(p, '#fbd67799', 1);
        ctx.restore();
      }
    }
  }
  if (tip && tool) {
    ctx.save();
    ctx.translate(...P(tip.z, tip.r));
    if (tool.type === 5 || tool.type === 7) ctx.scale(1, -1);
    if(tool.type===6) {
      ctx.fillStyle='#637c8e'; ctx.fillRect(0,0,k*17,k*tool.w);
      ctx.fillStyle='#ffc947'; ctx.fillRect(0,0,k*4,k*tool.w);
      ctx.restore();
    } else {
    let u = opt.preview ? 5 : k, W = tool.type === 3 ? tool.w : 8;
    ctx.fillStyle = '#687d8b';
    ctx.fillRect(u * 2, u * 3, Math.max(3, u * W), u * 14);
    ctx.beginPath();
    let edge = Lathe.blade(tool);
    for (let j = 0; j < edge.length; j += Math.max(1, Math.floor(edge.length / 100)))
      ctx.lineTo(u * j * Lathe.H, u * edge[j]);
    ctx.lineTo(u * W, u * 7);
    ctx.lineTo(u * 1, u * 7);
    ctx.closePath();
    ctx.fillStyle = '#ffc947';
    ctx.fill();
    ctx.strokeStyle = '#513619';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(3.8 * u, 3.8 * u, 1.3 * u, 0, Math.PI * 2);
    ctx.fillStyle = '#6b5833';
    ctx.fill();
    ctx.restore();
  }
  }
  if (cursor != null) {
    let v = Lathe.measure(m, cursor);
    line([X(cursor), 20], [X(cursor), h], '#ffda51', 2);
    if(v.sections?.length>1) label('Materiał Ø '+v.sections.map(([a,b])=>(2*a).toFixed(2)+'–'+(2*b).toFixed(2)).join('  /  '),12,h-31,'#ffda51','left',14);
    label('Z ' + cursor.toFixed(3) + '  Ø ' + v.x.toFixed(3) + '  otw. ' + v.i.toFixed(3), 12, h - 10,
        '#ffda51', 'left', 15);
  }
  if (opt.preview) {
    label('Ø' + m.x + ' × ' + m.l + '   /   mm', 12, h - 7, '#b3cbd6', 'left', 13);
  }
  const xy=x=>(x-cx)/k;
  canvas._plot={m,key,xy};
  return xy;
}
function drawDimensions(ctx, geo, X, Y, w, h, line, label) {
  let used = [], color = '#aac5d5', seen = new Set();
  for (let [i, p] of geo.nodes.entries()) {
    if (!p) continue;
    let key = 'Ø' + +(p.r * 2).toFixed(3);
    let text = (seen.has(key) ? '' : key + '  ') + 'Z' + +p.z.toFixed(3);
    seen.add(key);
    let width = text.length * 7.7 + 12, x = Math.max(8, Math.min(w - width - 32, X(p.z) - width / 2));
    let candidates = [];
    for (let dy of [-34, 33, -59, 58, -84, 83, -110, 110, -136, 136, -160, 160]) {
      for (let sx of [0, 55, -55, 125, -125]) {
        let y = Y(p.r) + dy, xx = Math.min(w - width - 30, Math.max(5, x + sx));
        if (y < 34 || y > h - 21 ||
            used.some(b => Math.abs(y - b.y) < 23 && xx + width > b.x && xx < b.x + b.width))
          continue;
        candidates.push({x: xx, y, width, cost: Math.abs(dy) + Math.abs(sx) * .6});
      }
    }
    let box = candidates.sort((a, b) => a.cost - b.cost)[0];
    if (!box) continue;
    used.push({...box, p, text});
  }
  for (let b of used) line([X(b.p.z), Y(b.p.r)], [b.x + b.width / 2, b.y], color, 1);
  for (let b of used) {
    ctx.fillStyle = '#213e56';
    ctx.fillRect(b.x, b.y - 10, b.width, 20);
    label(b.text, b.x + b.width / 2, b.y + 4, '#e1f4ff', 'center', 12);
  }
}
