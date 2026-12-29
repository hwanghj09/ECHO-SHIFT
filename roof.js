// Rooftop scenery. All vertical coordinates are relative to the fighter's feet.
(() => {
  'use strict';
  const {round, floor, sin, cos, PI} = Math;
  const ink = '#090618', dark = '#100a24', steel = '#221637', violet = '#392353';
  const rim = '#845184', rose = '#dc4480', hot = '#ff9272';
  const top = 80, bottom = 110;
  let cached;

  function paint(width) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = top + bottom;
    let c = canvas.getContext('2d');
    c.translate(0, top);
    const center = floor(width / 2);
    const lights = [], glints = [];
    let seed = 723;
    function rand(n) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return floor(seed * n / 4294967296);
    }
    function rect(color, x, y, w = 1, h = 1) {
      c.fillStyle = color;
      c.fillRect(round(x), round(y), w, h);
    }
    function rivet(x, y) {
      rect(ink,x,y,2,2);
      rect('#5b3967',x,y+2,2);
    }
    function cable(x, y, x2, y2, drop, size = 1) {
      const count = Math.max((x2 - x), Math.abs(y - y2) + drop * 4);
      for (let i = 0; i <= count; i++) {
        const t = i / count, a = x + (x2-x)*t, b = y + (y2-y)*t + drop * 4*t*(1-t);
        rect(ink,a,b,size,size);
        if (size >= 3 && i / count < .75) rect(violet,a,b);
      }
      for (const [xx,yy] of [[x,y],[x2,y2]]) {
        rect(ink,xx-2,yy-3,6,5);
        rect(steel,xx-1,yy-2,4,3);
        rect(rim,xx-1,yy-2,3);
      }
    }

    // Banded pipes with a quarter-circle elbow, in straight or reflected space.
    function pipe(x, y, length, height, r) {
      const palette = r === 5
        ? [ink, '#8a376d', '#55235e', violet, steel, steel, dark, dark, '#391744', ink, ink]
        : [ink, '#59305f', violet, steel, dark, ink, ink];
      for (let i = -r; i <= r; i++) {
        const color = palette[r+i];
        rect(color,x,y+i,length);
        for (let j = 0; j <= 20; j++) {
          const angle = j * PI / 40;
          rect(color,x+length+(r+3-i)*sin(angle),y+r+3-(r+3-i)*cos(angle),2);
        }
        rect(color,x+length+r+3-i,y+r+3,1,height);
      }
      for (let j = x + length - 9; j > x + 2; j -= 37) {
        rect(ink,j,y-r-1,6,2*r+3);
        rect(steel,j+1,y-r,3,2*r);
        rect(rim,j+1,y-r,3);
        rect('#512c5e',j+2,y-r+1,1,r+1);
      }
      rect(ink,x+length+1,y+r+7,2*r+5,5);
      rect(violet,x+length+2,y+r+8,2*r+3,2);
      rect(rim,x+length+2,y+r+8,3);
    }

    for (let side = 0; side < 2; side++) {
      c.save();
      if (side) { c.translate(width, 0); c.scale(-1,1); }
      const mast = side ? 14 : 28;
      cable(-8,-72,mast,-42,6,2);
      cable(-8,-59,mast,-45,4);
      rect(ink, mast,-60,2,48);
      rect(steel,mast,-54,1,46);
      rect(ink,mast-1,-45,5,16);
      rect(ink,mast-3,-43,8,3);
      rect('#c71858',mast-1,-61,4,2);
      rect(hot,mast,-61,2);
      if (side) {
        pipe(-8,-28,43,16,3);
        pipe(-8,-21,45,15,5);
      } else {
        rect(ink, -4,-32,44,26);
        rect(violet,-2,-31,40,20);
        rect(rose,-2,-32,41);
        rect(dark,0,-29,36,18);
        for (let j=0; j<5; j++) rect(steel,3,-28+j*3,24);
        rect(steel,31,-28,3,14);
        rect('#ed538c',31,-26,3);
        pipe(-6,-13,50,12,3);
      }
      rect(ink,40,-14,27,9);
      rect(steel,41,-13,25,5);
      rect(rim,41,-14,25);
      for (let j=0; j<6; j++) rect(ink,43+4*j,-12,2,4);
      c.restore();
    }

    // The wet deck. Reflection width and color depend on distance from the sun.
    rect(ink,0,-8,width, bottom+8);
    rect('#2e1744',0,-7,width,19);
    const flare = ['#ff9763','#ef565f','#ca3770','#9b2361','#792860','#522654','#42224a'];
    function reflection(x, dim) {
      const i = floor(Math.abs(x - center) / width * 16) + dim;
      return flare[Math.min(i,flare.length-1)];
    }
    for (let y = -7; y <= 11; y++) {
      for (let x=0; x<width;) {
        let len = 2 + rand(19);
        const shade = rand(9);
        rect(shade<3 ? [dark,steel,ink][shade] : reflection(x,rand(5)),x,y,len);
        x += len + rand(7);
      }
    }
    // Plate joints converge toward the horizon.
    for (const [start,end,offset] of [[-7,0,0],[0,8,32],[8,12,-7]]) {
      for (let x=center+offset-640; x<width+80; x+=64) {
        for (let y=start; y<end; y++) {
          const u = center+(x-center)*(1+y*.016);
          rect(ink,u,y,3);
          rect(reflection(x,1),u+3,y,2);
        }
      }
      rect(ink,0,start,width);
      for (let x=0; x<width;) {
        const len = 1+rand(28);
        rect(reflection(x,rand(3)),x,start+1,len);
        x+=len+rand(10);
      }
    }
    for (let i=0; i<width*.75; i++) {
      const x = rand(width), y = rand(18)-7;
      rect([ink,dark,steel,reflection(x,1)][i%4],x,y,rand(9)+1);
      if (i%25===0) glints.push([x,y,rand(100)]);
    }
    for (let i=0; i<68; i++) {
      const x = center + rand(90) - rand(90), y=rand(18)-7;
      rect(reflection(x,rand(3)),x,y,rand(10)+1);
    }
    for (let x=0; x<width; x+=64) {
      rect('#74386d',x,-7,62);
      rect(reflection(x,0),x+4,-7,35);
      rect(rose,x+7,-7,13);
      rect(rim,x+7,12,45);
    }
    // Fascia: alternating steel and recessed sections.
    for (let x=center-32-640, n=0; x<width; x+=64, n++) {
      if (x<-64) continue;
      const recessed = n % 2 === 0;
      rect(steel,x+1,14,62,13);
      rect(violet,x+2,14,60,3);
      rect('#4f3060',x+2,14,13);
      rect(ink,x+22,15,2,12);
      rect(ink,x+49,15,1,12);
      rect(dark,x+1,24,62,2);
      rect(rim,x+6,12,51);
      rect(reflection(x,rand(3)),x+3,12,21);
      rect(dark,x+5,29,54,bottom-30);
      rect(steel,x+6,29,52,2);
      rect(steel,x+8,32,13,29);
      rect(steel,x+27,31,31,34);
      rect(violet,x+37,34,19,3);
      for (let i=0; i<8; i++) rect(ink,x+28,38+3*i,26,2);
      for (let i=0; i<29; i++) {
        const u = x+rand(59)+2, v=15+rand(10);
        rect([dark,ink,violet,'#502243'][i%4],u,v,1,rand(4)+1);
      }
      for (const offset of [3,19,26,46,60]) rivet(x+offset,19);
      if (!recessed) {
        rect(ink,x+10,34,10,14);
        rect(violet,x+13,36,4,11);
        rect(rim,x+13,36,4);
        for (let j=0; j<3; j++) rect('#b2497e',x+10+j*3,26,2);
        if (n%4 === 1) pipe(x+7,53,31,44,3);
      } else {
        rect(ink,x+10,20,44,23);
        rect(violet,x+11,21,42,19);
        rect(steel,x+12,22,40,18);
        rect(ink,x+15,23,34,15);
        for (const offset of [12,50]) rivet(x+offset,24);
        lights.push(x+18);
      }
      rect(ink,x-6,28,11,65);
      rect(violet,x-4,29,8,46);
      rect(steel,x-3,31,7,42);
      rect(dark,x-2,34,3,30);
      rect(ink,x-5,42,10,3);
      rivet(x-1,30);
    }
    // Keep hanging cables in front of the luminous vent slots.
    const cables = document.createElement('canvas');
    cables.width = width;
    cables.height = bottom;
    c = cables.getContext('2d');
    for (let side=0; side<2; side++) {
      c.save();
      if (side) { c.translate(width,0); c.scale(-1,1); }
      const size = side ? 84 : 49;
      pipe(-6,36,size,44,5);
      pipe(-6,53,size-6,44,3);
      rect(rose,size-12,32,7);
      rect(rim,size-5,33,2);
      rect('#953a77',size-19,31,4);
      rect(rim,size-20,32,1);
      cable(size-9,20,size+85,18,29,3);
      cable(size-9,20,size+85,18,34);
      cable(size+24,16,size+101,19,49,2);
      c.restore();
    }
    cable(center-73,19,center+70,21,53,3);
    cable(center-73,19,center+70,21,42);
    return {canvas,cables,lights,glints};
  }

  const colors = {
    normal: ['#11d5f4','#aeffff','#ffc989'],
    boss: ['#ff305c','#ffa382','#ff737d'],
    echo: ['#41ebff','#ecffff','#afffff']
  };
  window.drawRoof = (ctx, width, groundY, time, mode) => {
    width=round(width);
    if (!cached || cached.canvas.width !== width) cached=paint(width);
    const [accent,edge,spark] = colors[mode] || colors.normal;
    const {canvas,cables,lights,glints}=cached;
    ctx.save();
    ctx.translate(0,round(groundY));
    ctx.drawImage(canvas,0,-top);
    const alpha=ctx.globalAlpha;
    for (const x of lights) {
      ctx.fillStyle=accent;
      ctx.globalAlpha=alpha * (.07 + .035*sin(time*3+x));
      ctx.fillRect(x-3,23,34,15);
      ctx.fillRect(x-6,20,40,20);
      ctx.globalAlpha=alpha*.82;
      for (let j=0; j<3; j++) {
        ctx.fillRect(x,25+j*4,12,2);
        ctx.fillRect(x+15,25+j*4,12,2);
      }
      ctx.fillStyle=edge;
      ctx.globalAlpha=alpha*.48;
      ctx.fillRect(x,25,12,1);
      ctx.fillRect(x+15,25,12,1);
    }
    ctx.globalAlpha=alpha;
    ctx.drawImage(cables,0,0);
    ctx.fillStyle=spark;
    for (const [x,y,phase] of glints) {
      const strength=sin(phase+time*(2+phase*.02));
      if (strength<.56) continue;
      ctx.globalAlpha=alpha*(strength-.56)*1.5;
      ctx.fillRect(x,y,round(strength*5),1);
    }
    ctx.globalAlpha=alpha;
    if (time%2<.2) {
      ctx.fillRect(28,-61,2,1);
      ctx.fillRect(width-16,-61,2,1);
    }
    // Dusty vapor, eight discrete frames per second.
    const tick=floor(time*8);
    for (const vent of [54,width-54]) {
      ctx.fillStyle=mode === 'echo' ? '#81f9ff' : '#ffc8f6';
      for (let i=0;i<11;i++) {
        const t=((tick+i*7+vent)%38)/38;
        ctx.globalAlpha=alpha*.14*(1-t);
        const x=vent+i%5*3-6-17*t+sin(t*6+i)*t*6;
        ctx.fillRect(round(x),-15-round(t*25),round(2+t*10),round(2+t*3));
      }
    }
    ctx.restore();
  };
})();
