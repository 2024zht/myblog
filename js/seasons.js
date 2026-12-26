// Four views of the same lake. Only the selected season runs.
(() => {
  const { sin, cos, PI, min, max, exp } = Math;
  const H = 1080, shore = 704;

  const breeze = t => sin(.82*t) + .47*sin(1.73*t) + .3*sin(.43*t);
  function landscape(base, motion, w, scale, season) {
    let c = base.getContext('2d', { alpha: false });
    c.scale(scale, scale);
    let seed = 3247;
    function rand(a = 0, b = 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return a + (b - a) * seed / 4294967296;
    }
    const pick = colors => colors[Math.floor(rand(0, colors.length))];
    function wash(y, bottom, colors) {
      const g = c.createLinearGradient(0, y, 0, bottom);
      colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
      c.fillStyle = g;
      c.fillRect(0, y, w, bottom - y);
    }
    function glow(x, y, r, color) {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, color.slice(0, 7) + '00');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    function oval(x, y, rx, ry, color, angle = 0) {
      c.fillStyle = color;
      c.beginPath();
      c.ellipse(x, y, rx, ry, angle, 0, PI * 2);
      c.fill();
    }
    function curve(x, y, a, b, u, v, line, color) {
      c.strokeStyle = color;
      c.lineWidth = line;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(a, b, u, v);
      c.stroke();
    }
    function poly(color, ...points) {
      c.fillStyle = color;
      c.beginPath();
      for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
      c.fill();
    }

    // Sunlit cloud banks, built from irregular clusters of small brush marks.
    function cloud(x, y, r) {
      c.save();
      c.translate(x, y);
      c.scale(r, r);
      const puffs = [];
      for (let i = 0; i < 36; i++) {
        const dx = rand(-205, 205);
        const size = rand(12, 82) * (1 - Math.abs(dx) / 260);
        puffs.push([dx, -size * rand(.25, 1.4), size]);
      }
      for (const [dx, dy, size] of puffs) {
        oval(dx, dy, size * 1.3, size, '#fffef3ba');
        for (let i = 0; i < 23; i++) {
          const a = rand(0, PI * 2), radius = size * rand(.08, .36);
          oval(dx + size * cos(a) * 1.15, dy + size * sin(a) * .85, radius * 1.3, radius, '#fffef39c');
        }
      }
      for (let i = 0; i < 90; i++) {
        const dx = rand(-245, 245);
        oval(dx, rand(-17, 25), rand(8, 77), rand(1, 9), '#fafffa6e');
      }
      c.restore();
    }
    const spring = season === 'spring', summer = season === 'summer';
    const autumn = season === 'autumn', winter = season === 'winter';
    const skies = {
      spring: ['#338dcc', '#87d5f1', '#d6f3f5', '#fff6d7', '#ffefc2'],
      summer: ['#0862b9', '#168edf', '#82e1ff', '#edfffc'],
      autumn: ['#545889', '#de7871', '#ffbb60', '#ffe1ac', '#ffe5c0'],
      winter: ['#101c4b', '#435ca0', '#b09acb', '#ffc9b6', '#fff4ef']
    };
    wash(0, H, skies[season]);
    const sun = w * (autumn ? .32 : winter ? .63 : .29);
    const portrait = w < H;
    const cloudScale = min(1, w / 1350);
    if (winter) {
      for (let i = 0; i < w*.18; i++) {
        const x = rand(0, w), y = rand(0, 374);
        oval(x, y, rand(.5, 1.7), 1, '#fffdeca1');
        if (i % 8 === 0) glow(x, y, 10, '#d6eaff8c');
      }
      glow(sun, 226, 176, '#c5e3ff87');
      oval(sun, 226, 41, 41, '#fffae0');
      glow(sun, 226, 57, '#fffbee');
    } else if (autumn) {
      glow(sun, 364, 477, '#ffe469f2');
      oval(sun, 364, 51, 51, '#fffddc');
      for (let i = 0; i < 72; i++) {
        oval(rand(0, w), rand(140, 436), rand(28, 184), rand(1, 4), '#ffdf964f', -.03);
      }
    } else {
      glow(sun, 232, 590, summer ? '#91f7ff57' : '#fffbc9cc');
      for (let i = 0; i < 19; i++) cloud(rand(0, w), rand(435, 602), rand(.12, .54));
      if (summer) {
        for (const [x, y, r] of [[.72, 326, .85], [.74, 396, 1.26], [.61, 417, .91], [.29, 408, 1.36]]) {
          cloud(w*x, y, r * min(1, .42 + cloudScale));
        }
      }
      cloud(w * .08, 376, 1.57 * cloudScale);
      cloud(w * .89, 394, 1.68 * cloudScale);
      cloud(w * .565, 261, .43 * cloudScale);
      for (let i = 0; i < 150; i++) {
        const y = rand(80, 518);
        oval(rand(0, w), y, rand(30, 175), rand(.4, 2.6), '#ffffff20', -.065);
      }
    }

    // Fractal ridgelines fade from blue to jade with distance.
    function ridge(heights, top, low, roughness) {
      const samples = new Float32Array(Math.ceil(w) + 1);
      function segment(a, ya, b, yb, size) {
        samples[a] = ya;
        samples[b] = yb;
        if (b - a < 2) return;
        const m = (a + b) >> 1, ym = (ya + yb) / 2 + rand(-size, size);
        segment(a, ya, m, ym, size * .61);
        segment(m, ym, b, yb, size * .61);
      }
      const step = w / (heights.length - 1);
      for (let i = 1; i < heights.length; i++)
        segment(Math.round(step * (i - 1)), heights[i - 1], Math.round(step * i), heights[i], roughness);
      const g = c.createLinearGradient(0, min(...heights), 0, shore);
      g.addColorStop(0, top);
      g.addColorStop(1, low);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, shore + 2);
      for (let x = 0; x < samples.length; x++)
        c.lineTo(x, samples[x] - rand(0, 4));
      c.lineTo(w, shore + 2);
      c.fill();
      for (let i = 0; i < w * 2; i++) {
        const x = Math.floor(rand(0, w)), y = rand(samples[x], shore);
        oval(x, y, rand(1, 8), rand(.6, 3), pick(['#fffcc912', '#2566920c']), -.37);
      }
      return samples;
    }
    const mountains = {
      spring: ['#80aed2', '#e9f4ec', '#528db7', '#c5e6e3', '#317f9c', '#98cbd1', '#296d82', '#85c2b6'],
      summer: ['#589fd4', '#befaff', '#247eab', '#9ddde2', '#0e7284', '#64c8ae', '#125d56', '#41ad75'],
      autumn: ['#cd6860', '#ffe492', '#9a505c', '#ffc176', '#6a4056', '#e08255', '#463452', '#a3544c'],
      winter: ['#8c8bc5', '#f7cfdf', '#616ca8', '#ebcae3', '#445a94', '#a1b5d3', '#2b4273', '#869ac5']
    };
    const m = mountains[season];
    ridge([385,422,372,462,485,431,478,398,454,358,378], m[0], m[1], 29);
    if (winter) {
      // Broken ridgelines and narrow snow gullies follow the same height field.
      const peaks = portrait
        ? [453,399,336,382,405,441,397,345,297,357,402]
        : [407,376,391,351,286,355,327,376,420,404,407,365,384,334,271,316,336,318,378,392,369];
      const snowline = ridge(peaks, '#7883b6', '#bcbada', 25);
      for (let x = 0; x < w; x++) {
        const y = snowline[x];
        const slope = snowline[min(snowline.length-1, x+16)] - snowline[max(0,x-16)];
        const len = max(0, (398-y)*.52 + 10*sin(x*.072) + 6*cos(x*.19));
        for (let j = 0; j < len; j += 2) {
          const u = x + j*.32;
          const seam = sin(u*.116) + .5*sin(u*.33) + .32*cos(u*.092 + j*.15);
          const depth = j / len + .21*seam + rand(-.065,.065);
          if (depth > .95) continue;
          c.fillStyle = slope + 11*seam < 0
            ? (depth < .6 ? '#ffe5e0' : '#ddd4ed')
            : (depth < .49 ? '#c6d2f3' : '#a0abdb');
          c.fillRect(x, y+j-1, 1.7, 3);
        }
      }
    }
    ridge([414,462,491,558,504,552,447,486,425], m[2], m[3], 24);
    ridge([465,504,565,598,570,514,474], m[4], m[5], 30);
    ridge([516,577,601,652,648,600,523,506], m[6], m[7], 18);
    glow(sun, 410, 410, autumn ? '#ffb852b5' : winter ? '#f8daf047' : summer ? '#defff757' : '#fffee8a8');
    for (let i = 0; i < 65; i++) {
      oval(rand(0, w), rand(548, 676), rand(40, 230), rand(.6, 4), '#fffde92c');
    }
    const pink = summer ? ['#094845','#11694c','#20945c','#4fbb51','#9ada58']
      : autumn ? ['#8e521b','#c78214','#f1ac0e','#ffd431','#fff588']
      : ['#ae6584','#dd8ca4','#f6b0c5','#ffced5','#fff0e8'];
    const green = autumn ? ['#887022','#bc9015','#eac51b','#ffe44a','#fff7a3']
      : summer ? ['#073f46','#0c6054','#19844b','#55ac3e','#abcd46']
      : ['#226258','#398567','#75aa56','#b2d86a','#eff595'];
    function grove(x, y, r, colors, tall = 1) {
      c.save();
      c.translate(x, y);
      if (autumn) c.scale(.85*r, 1.16*r*tall);
      else c.scale(r, r * tall);
      c.fillStyle = '#475c50';
      c.fillRect(-.042, -1.8, .084, 1.8);
      oval(0, -1.22, autumn ? .73 : .93, .74, colors[0]);
      for (let j = 0; j < 44; j++) {
        let dx = rand(-.97, .97);
        const dy = rand(-.73, .73);
        if (dx * dx + dy * dy > 1) continue;
        if (autumn) dx *= .89 + .48*dy;
        const level = min(3, max(0, Math.floor(1.8 - (dx + dy) * 1.5 + rand(-1, 1))));
        oval(dx, dy - 1.3, .32, .27, colors[level]);
        for (let k = 0; k < 18; k++) {
          oval(dx + rand(-.34, .3), dy - 1.39 + rand(-.25, .22), rand(.026, .12), rand(.022, .082), colors[level + 1]);
        }
      }
      c.restore();
    }
    function house(x, y, size) {
      c.save();
      c.translate(x, y);
      c.scale(size, size);
      poly('#fff5df', -32, 0, -32, -19, -18, -34, 27, -19, 27, 0);
      poly('#c9d8d5', -5, 0, -5, -19, 28, -19, 28, 0);
      poly('#36566b', -36, -17, -19, -36, 17, -36, 34, -17, -5, -17, -19, -32, -31, -17);
      for (let i = -26; i < 25; i += 10) {
        c.fillStyle = '#586472';
        c.fillRect(i, -13, 5, 9);
      }
      c.restore();
    }
    // Snow rests on each bough, with the lower needles still visible beneath it.
    function fir(x, y, height, distant = false) {
      c.save();
      c.translate(x, y);
      c.scale(height / 200, height / 200);
      c.fillStyle = '#3a364b';
      c.fillRect(-3, -184, 6, 184);
      const tiers = distant ? 7 : 12;
      for (let j = tiers; j > 0; j--) {
        const tip = -202 + (j - 1) * 156 / tiers;
        const width = 7 + 39 * j / tiers;
        const drop = 28 + j * 19 / tiers;
        for (const side of [-1, 1]) {
          const end = side * width * rand(.79, 1.18);
          const dark = distant ? '#455680' : '#162f50';
          poly(dark, 0, tip, end, tip + drop, -side * 3, tip + drop - 7);
          for (let i = 0; i < (distant ? 4 : 13); i++) {
            const d = rand(.03, .98), u = end * d, v = tip + d * drop;
            poly(dark, u, v, u + 9 * side, v + 14, u - side * 5, v + 10);
          }
          const snow = distant ? '#9cafd1' : side === -1 ? '#f8f4fc' : '#bfd3ef';
          curve(0, tip + 5, end * .54, tip + drop * .86, end, tip + drop, 6, snow);
          for (let k = 0; k < (distant ? 3 : 9); k++) {
            const d = rand(0, 1);
            oval(end * d, tip + 4 + (drop - 4) * d * (1.5 - .5*d), rand(4, 10), rand(3, 6), snow, side * .53);
          }
        }
      }
      c.restore();
    }

    function cabin(x, y, size) {
      c.save();
      c.translate(x, y);
      c.scale(size, size);
      c.fillStyle = '#5f4852';
      c.fillRect(24, -85, 12, 41);
      oval(30, -85, 9, 4, '#fff5ed');
      poly('#67414a', -72, 0, -72, -40, -38, -84, -2, -40, -2, 0);
      poly('#42314a', -2, 0, -2, -46, 64, -46, 64, 0);
      for (let i = 0; i < 7; i++) {
        c.fillStyle = '#281d344d';
        c.fillRect(-72, -6*i, 135, 1.7);
      }
      poly('#293152', -82, -35, -38, -93, 40, -93, 79, -39, -2, -36, -38, -79);
      poly('#c1d5f4', -38, -94, 40, -94, 77, -45, 0, -44);
      curve(-80, -39, -59, -69, -38, -94, 9, '#ffefe9');
      curve(-38, -94, -12, -93, 40, -94, 9, '#fff6f2');
      curve(-38, -94, -22, -71, 1, -44, 8, '#ffefe9');
      for (let i = 0; i < 19; i++) oval(i * 4, -45, 6, rand(3, 6), '#e2ecff');
      for (const [u, v] of [[-39, -51], [-54, -19], [-25, -19], [13, -20], [43, -20]]) {
        glow(u, v, 29, '#ff9225ba');
        c.fillStyle = '#ffcf6e';
        c.fillRect(u - 7, v - 9, 14, 18);
        c.fillStyle = '#fff4b3';
        c.fillRect(u - 7, v, 14, 8);
        c.fillStyle = '#965030';
        c.fillRect(u - 1, v - 9, 2, 18);
        c.fillRect(u - 7, v - 2, 14, 2);
      }
      oval(0, 2, 89, 5, '#d7e7fc');
      glow(-24, 0, 43, '#ffb74785');
      c.restore();
    }

    function winterShore() {
      const size = min(1.28, w / 1050 + .24);
      const lodge = w * .285;
      c.lineCap = 'round';
      for (let x = 0; x < w; x += rand(6, 19))
        fir(x, shore - 5, rand(30, 79) * (.75 + Math.abs(x/w - .5)), true);
      wash(shore - 12, shore, ['#dae1fa', '#b6bce2', '#879fcb']);
      for (const x of [.48, .57, .66, .78]) cabin(w * x, shore - 7, .26 * size);
      for (let i = 0; i < 3; i++) {
        const x = i === 0 ? 0 : w;
        oval(x, 725 - 14*i, w * (.44 - i*.06), 32, '#bacfec');
        oval(x, 721 - 14*i, w * (.44 - i*.06), 31, '#e4ecff');
      }
      for (let i = 0; i < 29; i++) {
        const right = i % 2;
        const x = right ? rand(.73, 1.05)*w : rand(-.03, .36)*w;
        fir(x, right ? 712 : 731, rand(69, 202) * size);
      }
      cabin(lodge, 745, size);
      for (const x of [.04, .112, .95, .89]) fir(w*x, x < .5 ? 746 : 723, rand(160, 241)*size);
      for (let i = 0; i < 180; i++) {
        const d = rand(0, 1);
        oval(lodge + rand(-1, 1) * (90 - d*55)*size, 758 + 151*d, rand(2, 12), rand(.5, 1.6), '#ffd48679');
      }
      // Irregular shelves of ice and soft drifts on the near shore.
      for (let i = 0; i < 80; i++) {
        const x = rand() < .5 ? rand(-.05, .23) : rand(.73, 1.09);
        oval(x*w, rand(839, 1010), rand(10, 67), rand(1, 5), '#deebff95');
      }
      for (let j = 0; j < 3; j++) {
        const y = 963 + j*51;
        const g = c.createLinearGradient(0, y - 45, 0, y + 70);
        g.addColorStop(0, '#fcf5fc');
        g.addColorStop(1, '#9eb6df');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0, H);
        for (let x = 0; x <= w + 3; x += 3)
          c.lineTo(x, y + 28*sin(6*x/w + 2*j) + 12*cos(.012*x) - 90*(x/w - .5)**2);
        c.lineTo(w, H);
        c.fill();
      }
      for (const [x, height] of [[.05, 418], [.13, 229], [.96, 460], [.91, 299]]) {
        fir(w*x, 1013, height * min(1, w / 990 + .11));
      }
      // Lantern light spills across the snow beside a short wooden fence.
      const edge = min(w*.29, 461);
      c.save();
      c.translate(w-edge, 1006);
      c.scale(min(1, w/860+.21), min(1, w/860+.21));
      for (const y of [-24, -53]) {
        curve(0,y,200,y-11,500,y-7,15,'#4d4358');
        curve(0,y-7,200,y-19,500,y-14,7,'#edf5ff');
      }
      for (let x = 0; x < 520; x += 109) {
        c.fillStyle = '#4b3542';
        c.fillRect(x-10,-78,20,86);
        c.fillStyle = '#805055';
        c.fillRect(x-9,-78,7,84);
        oval(x,6,26,6,'#d5e1f8');
        oval(x,-78,15,6,'#f8f6ff');
      }
      glow(0, -103, 109, '#ffc050cd');
      oval(-4, 8, 84, 13, '#ffcf7a77');
      c.fillStyle = '#422f42';
      c.fillRect(-19,-86,38,7);
      c.fillStyle = '#ffde85';
      c.fillRect(-16,-125,32,39);
      for (const x of [-16,0,16]) curve(x,-125,x,-110,x,-86,3,'#623539');
      poly('#403445',-26,-122,0,-146,26,-122);
      curve(-24,-126,0,-152,24,-126,8,'#ffffff');
      glow(0,-104,29,'#fffac1ed');
      c.restore();
      for (let i = 0; i < 1000; i++)
        oval(rand(0, w), rand(995, H), rand(.4, 2.4), 1, '#ffffff92');
      const flakes = Array.from({ length: Math.round(w * .32 + 115) }, () => ({
        x: rand(0, w + 240), y: rand(0, H + 40), phase: rand(0, 6.28), r: .6 + rand()**3 * 4
      }));
      return (t, wind) => {
        for (let i = 0; i < 17; i++) {
          const d = (i / 17 + .14*t) % 1;
          const x = lodge + (30 + 63*d + 7*sin(d*8+t))*size;
          oval(x, 745 - (91 + d*114)*size, (6 + 15*d)*size, (8 + 8*d)*size,
            'rgba(244,236,252,' + .18*(1-d) + ')');
        }
        for (const p of flakes) {
          const x = (p.x + (9 + p.r * 5)*t) % (w + 240) - 120 + 18*wind + 16*sin(t + p.phase);
          const y = (p.y + (21 + 13*p.r)*t) % (H + 40) - 20;
          oval(x, y, p.r, p.r, p.r > 3 ? '#ffffffb0' : '#ffffffda');
        }
      };
    }

    if (!winter) {
      for (let x = 0; x < w; x += rand(5, 14)) {
        const near = Math.abs(x / w - .5) * 2;
        grove(x, shore - 10, rand(4, 12) + 17 * near, rand() < .28 ? pink : green, rand(.76, 1.9));
      }
      for (const x of [.13, .17, .21, .24, .28, .72, .76, .82, .87]) house(w * x, shore - 8, rand(.42, .88));
      for (let x = 0; x < w; x += rand(6, 23)) {
        grove(x, shore - 4, rand(3, 10), rand() < .55 ? green : pink);
      }
      wash(shore - 6, shore, [green[3], '#8b9566', '#65604d']);
    }
    const water = {
      spring: ['#addad9','#6fc7d1','#43acc1','#24899f'],
      summer: ['#7fefda','#20cbcf','#0797b3','#166695'],
      autumn: ['#ffd37a','#db8347','#9a5051','#43334f'],
      winter: ['#b1b6df','#7c9fd2','#394e8d','#213665']
    };
    wash(shore, H, water[season]);
    c.save();
    c.globalAlpha = .47;
    for (let y = 0; y < H - shore; y += 2) {
      const shift = rand(-1, 1) * (3 + y * .13);
      c.drawImage(base, 0, (shore - 3 - y * .81) * scale, base.width, 2 * scale, shift, shore + y, w, 2.2);
    }
    c.restore();
    glow(sun, 815, 290, autumn ? '#ffc342cc' : winter ? '#ffd2db65' : '#fffed293');
    for (let i = 0; i < w * 2.4; i++) {
      const x = rand(0, w), y = rand(shore, H);
      oval(x, y, rand(1, 24), rand(.2, 1.15), pick(['#fffdee67', '#e1ffff55', '#056d881c']));
    }
    if (winter) {
      const snow = winterShore();
      c = motion.getContext('2d');
      c.scale(scale, scale);
      return t => {
        c.clearRect(0, 0, w, H);
        snow(t, breeze(t));
      };
    }

    // Paint the boat once at high resolution, then sample it upside down for the ripples.
    const boat = document.createElement('canvas');
    const boatScale = portrait ? .76 : 1;
    function rigBoat() {
      const sky = c;
      boat.width = 360;
      boat.height = 384;
      c = boat.getContext('2d');
      c.scale(3, 3);
      c.translate(60, 128);
      c.lineJoin = 'round';
      c.lineCap = 'round';
      const spar = '#65463d';
      curve(-47, -13, -20, -66, 4, -113, .83, '#695f59');
      curve(4, -113, 27, -66, 50, -17, .84, '#68564a');
      curve(4, -116, 4, -68, 4, -11, 1.9, spar);
      curve(-41, -25, -22, -24, 4, -24, 2.2, spar);

      // Bowed canvas, translucent seams and a shaded fold along the mast.
      const linen = c.createLinearGradient(-42, -56, 2, -53);
      linen.addColorStop(0, '#ffdda2');
      linen.addColorStop(.52, '#fff9e3');
      linen.addColorStop(.86, '#fffff5');
      linen.addColorStop(1, '#dfdbcc');
      c.beginPath();
      c.moveTo(2, -109);
      c.quadraticCurveTo(-29, -65, -41, -27);
      c.quadraticCurveTo(-24, -23, 2, -26);
      c.fillStyle = linen;
      c.fill();
      curve(2, -109, -29, -65, -41, -27, 1.15, '#fff8d4');
      for (let i = 1; i < 5; i++) {
        const y = -109 + 16 * i;
        curve(2, y, 2 - 4.8 * i, y + 2, 2 - 10.4 * i + .4 * i * i, y, .72, '#c5a47c96');
      }
      c.beginPath();
      c.moveTo(7, -100);
      c.quadraticCurveTo(19, -52, 10, -26);
      c.quadraticCurveTo(31, -21, 46, -24);
      c.closePath();
      const jib = c.createLinearGradient(10, -45, 40, -54);
      jib.addColorStop(0, '#a3bdcc');
      jib.addColorStop(.53, '#edf5ed');
      jib.addColorStop(1, '#fff9df');
      c.fillStyle = jib;
      c.fill();
      curve(7, -100, 26, -62, 46, -24, 1.2, '#fff6d3');
      curve(12, -42, 24, -38, 37, -41, 1, '#b3bfc1');
      curve(12, -31, 28, -27, 42, -30, 2.4, '#e48358');
      curve(3, -55, -6, -31, -16, -12, .7, '#726253');

      // Cabin, brass-edged ports, teak rail and swept bow.
      poly('#fff2ce', -26, -12, -19, -20, 7, -20, 17, -12);
      poly('#ac613e', -24, -19, -21, -21, 8, -21, 12, -19);
      for (const x of [-16, -8, 0]) {
        c.fillStyle = '#375468';
        c.fillRect(x, -18, 5.8, 4);
      }
      curve(-44, -14, -46, -18, -43, -22, 1, spar);
      curve(-43, -22, -36, -21, -30, -21, .95, spar);
      curve(-31, -21, -31, -16, -30, -13, .9, spar);
      c.beginPath();
      c.moveTo(-49, -15);
      c.quadraticCurveTo(-4, -9, 55, -19);
      c.quadraticCurveTo(46, -2, 28, 0);
      c.lineTo(-30, 0);
      c.quadraticCurveTo(-45, -2, -49, -15);
      c.fillStyle = '#183f55';
      c.fill();
      curve(-48, -13, -2, -7, 53, -17, 3.4, '#fff1c7');
      curve(-49, -16, -2, -9, 55, -20, 1.9, '#9c482f');
      curve(-39, -4, 15, 0, 42, -7, 2.2, '#e06b42');
      for (const x of [-26, -15, -4, 7, 18]) oval(x, -7.6, 1.3, 1.2, '#ffdc93');
      c = sky;
    }
    rigBoat();

    function sail(t, wind) {
      c.save();
      const bob = 1.3 * sin(t * 1.57);
      c.translate(w * .655 + 6 * sin(t * .29), 824 + bob);
      c.scale(boatScale, boatScale);
      oval(-4, 1, 64, 3.5, '#24566669');
      c.save();
      c.rotate(.018 * sin(t * 1.21) - .009 * wind);
      c.drawImage(boat, -60, -128, 120, 128);
      const flutter = 1.8 * sin(t * 4) + wind;
      poly('#e74432', 4, -116, -5, -118 + flutter, -17, -113 + flutter, 4, -108);
      c.restore();
      for (let i = 0; i < 36; i++) {
        const shift = (3 + i * .29) * sin(1.62 * i + t * 2) + 3 * cos(.42 * i - t);
        c.globalAlpha = (.58 - i * .014) * (.77 + .23 * sin(i * 5.4 + t));
        c.drawImage(boat, 0, 372 - i * 10, 360, 10, -60 + shift, 1 + i * 2, 120, 1.65);
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 9; i++) {
        const x = (i % 2 ? 1 : -1) * (33 + i * 5 + 5 * sin(t + i));
        oval(x, (i % 3) * 2.6, 8 + 5 * cos(i + t), .8, '#fafff1ba');
      }
      c.restore();
    }
    // The banks shelter small groves, with blades of grass and wildflowers at the lens.
    function bank(right, width, y, height) {
      c.save();
      if (right) { c.translate(w, 0); c.scale(-1, 1); }
      oval(width * .47, y + 6, width * .54, 10, '#25565867');
      poly('#487865', 0, y, 0, y - height, width, y - 3);
      for (let i = 0; i < 700; i++) {
        const x = rand(0, width);
        oval(x, y - (1 - x / width) * rand(0, height), rand(3, 24), rand(.6, 3), pick(green));
      }
      for (let i = 0; i < 17; i++) {
        const x = rand(0, width * .91);
        grove(x, y - 7, (1 - x / width) * rand(22, 68) + 9, i % 3 ? pink : green, rand(.7, 1.3));
      }
      c.restore();
    }
    bank(true, w * .22, 753, 38);
    bank(false, w * .24, 802, 53);
    function blade(x, y, len, angle, color, width = .117) {
      const dx = len * sin(angle), dy = len * cos(angle);
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + dx * .48 + dy * width, y + dy * .35 - dx * width, x + dx, y + dy);
      c.quadraticCurveTo(x + dx * .45 - dy * width, y + dy * .6 + dx * width, x, y);
      c.fill();
    }
    // A split fan with a long petiole and fine veins radiating from its base.
    const ginkgoColors = ['#b67b0c','#d99409','#efb20c','#ffca13','#ffde32','#ffed65','#fff598'];
    const fan = new Path2D(
      'M0 0 Q-.25 -.29 -.89 -.42 Q-.97 -.53 -.79 -.67 Q-.77 -.77 -.61 -.8 ' +
      'Q-.52 -.96 -.36 -.92 Q-.16 -1.05 -.09 -.94 L0 -.69 L.09 -.96 ' +
      'Q.22 -1.04 .37 -.92 Q.54 -.95 .63 -.81 Q.78 -.79 .8 -.67 ' +
      'Q.98 -.52 .88 -.41 Q.28 -.29 0 0Z'
    );
    function ginkgo(x, y, size, angle, color, tilt = 1) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(size * tilt, size);
      curve(0,.54, -.06,.32, 0,-.04, .039, '#a06012');
      c.fillStyle = color;
      c.fill(fan);
      c.lineWidth = .018;
      c.strokeStyle = '#9f570b61';
      c.stroke(fan);
      for (const side of [-1, 1]) {
        for (const theta of [.15,.36,.57,.78,.99]) {
          const dx = side*sin(theta);
          curve(0,0,dx*.29,-.34,dx*.92,-cos(theta)*.92,.019,'#fffbb38c');
        }
      }
      c.restore();
    }
    function foliage() {
      const tones = ['#083f3d','#056149','#118148','#48a829','#85ca2c','#cfed3b'];

      const leafCount = autumn ? 86 : 144;
      for (let j = 0; j < leafCount; j++) {
        const a = rand(0, 2*PI), r = rand(12, 108);
        const x = r*cos(a), y = r*sin(a)*.82;
        const index = Math.floor(rand(0, 4) + (y < -5 ? 1 : 0));
        if (j % 8 === 0) curve(0, 0, x*.48, y*.28, x, y, 2, '#5b3630');
        if (autumn) {
          const tint = ginkgoColors[index + (j % 3 === 0 ? 1 : 0) + (j > leafCount*.72 ? 1 : 0)];
          ginkgo(x, y, rand(18, 37), a + rand(.45, 2.7), tint, .83 + .17*cos(j));
        } else {
          const angle = PI/2 - a + rand(-1.1, 1.1);
          const len = rand(23, 48);
          blade(x, y, len, angle, tones[index], .47);
          curve(x, y, x + len*.45*sin(angle), y + len*.45*cos(angle),
            x+len*.9*sin(angle), y+len*.9*cos(angle), 1.2, '#dbff64a1');
        }
      }
    }
    function lotus(x, y, r) {
      c.save();
      c.translate(x, y);
      c.scale(r, r);
      oval(0, 1, 37, 4, '#214c6254');
      for (let i = 0; i < 7; i++) oval(sin(i*3)*4, i*2, 19-2*i, .72, '#ffd8de7a');
      curve(0, 0, -4, -27, 1, -54, 2.4, '#4e852f');
      function petal(angle, length, width, tip) {
        c.save();
        c.translate(0, -52);
        c.rotate(angle);
        const g = c.createLinearGradient(0, 0, 0, -length);
        g.addColorStop(0, '#fbd7c4');
        g.addColorStop(.47, '#ffe6ee');
        g.addColorStop(1, tip);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0,0);
        c.bezierCurveTo(-width,-4,-width*.86,-length*.52,0,-length);
        c.bezierCurveTo(width*.86,-length*.54,width,-4,0,0);
        c.fill();
        curve(0,0,-width*.18,-length*.53,0,-length,.65,'#fe8bada6');
        c.restore();
      }
      for (let i = -3; i <= 3; i++) petal(i*.37, 40-Math.abs(i)*2, 13,'#e72b71');
      oval(0,-61,9,5,'#ffbf22');
      for (let i = -3; i <= 3; i++) curve(i*1.9,-58,i*2.6,-62,i*3.2,-67+cos(i*4),1.5,'#ffca34');
      for (const i of [-3,3,-2,2,-1,1]) petal(.48*i, 16+Math.abs(i)*6, 11,'#ff6798');
      petal(0,14,10,'#ff93ac');
      c.restore();
    }
    function lilyPond() {
      for (let i = 0; i < w*.075; i++) {
        const d = rand(0, 1), side = rand() < .5;
        const x = side ? rand(0, .27)*w : rand(.77, 1)*w;
        const y = 849 + 172*d + (side ? 12 : -17);
        const r = (14 + 37*d) * rand(.54,1.32);
        oval(x, y+3, r, .24*r, '#09555f87');
        c.beginPath();
        c.moveTo(x, y);
        c.ellipse(x, y, r, r*.245, rand(-.1,.1), .87, 6.72);
        c.fillStyle = pick(['#4ea043','#95c937','#38955c','#88be31']);
        c.fill();
        c.strokeStyle = '#dbf580';
        c.lineWidth = 1;
        c.stroke();
      }
      for (const [x, y, r] of [[.045,929,1.25],[.12,900,.82],[.217,973,1.12],[.81,934,.75],[.904,928,1.28],[.96,867,.66]])
        lotus(x*w, y, r*min(1,w/1050+.29));
    }
    function dragonflies(t) {
      for (let i = 0; i < 4; i++) {
        const a = t*.78 + i*2.6;
        c.save();
        c.translate(w*(i%2 ? .82 : .19) + min(w*.12,115)*sin(a), 826 + 28*cos(a*1.4) + 7*sin(t*3+i));
        c.rotate(.24*sin(a));
        const size = (i+3)*.16;
        c.scale(size, size);
        curve(-22,0, -10,0, 7,0, 2.6, '#c54920');
        oval(9,0,3.6,3,'#703832');
        for (const d of [-1,1]) {
          const spread = d * (.73 + .25*sin(37*t+i));
          oval(1,12*spread,4,14*Math.abs(spread),'#edffffc9',d*.31);
          oval(-6,9*spread,3,12*Math.abs(spread),'#d6faffb3',d*.76);
        }
        c.restore();
      }
    }
    function birds(t) {
      for (let i = 0; i < 9; i++) {
        const x = (t*33 + w*.47 + 202) % (w + 240) - 202 + Math.abs(i-4)*42;
        const y = 262 + i*15 + 8*sin(.6*t + i);
        const size = 9 + 2*sin(i);
        const flap = size*.48*sin(t*4.3 + i*2);
        for (const d of [-1,1]) curve(x,y,x+d*size*.42,y-7,x+d*size,y+flap,1.85,'#532833');
      }
    }

    if (summer) lilyPond();
    function meadow(x) {
      return 1090 - 206 * exp(-x * 5.2 / w) - 165 * exp((x / w - 1) * 4.9) + 10 * sin(x * .019);
    }
    for (let x = 0; x < w; x += 2) {
      const y = meadow(x) + 47;
      c.fillStyle = autumn ? '#813c21' : '#5c942f';
      c.fillRect(x, y, 3, H - y);
    }
    // Render small tufts once. Each tuft bends around its root as a gust passes.
    function tuft(palette) {
      const sprite = document.createElement('canvas');
      const resolution = max(1, scale);
      sprite.width = Math.ceil(180 * resolution);
      sprite.height = Math.ceil(148 * resolution);
      const previous = c;
      c = sprite.getContext('2d');
      c.scale(resolution, resolution);
      c.translate(90, 148);
      const tilt = rand(-.22, .27);
      for (let j = 0; j < 12; j++) {
        const x = rand(-12, 12);
        const flower = j === 11 && rand() < .57;
        const h = flower ? rand(94, 132) : rand(51, 108);
        const lean = tilt + rand(-.46, .46);
        const width = flower ? 1.1 : rand(1.1, 2.5);
        const u = x + h * lean;
        const v = -h * (1 - .36 * lean * lean);
        const mid = x + lean * h * .16;
        c.fillStyle = pick(palette);
        c.beginPath();
        c.moveTo(x - width * .52, 0);
        c.quadraticCurveTo(mid - width, -h * .54, u, v);
        c.quadraticCurveTo(mid + width, -h * .54, x + width * .52, 0);
        c.fill();
        if (flower && autumn) {
          for (let i = 0; i < 12; i++) {
            const side = i % 2 ? 1 : -1;
            oval(u + side*2 - lean*i*1.6, v+i*1.7, 1.9, 5.7, '#ffdd9cc9', side*.47+lean);
          }
        } else if (flower) {
          const color = pick(['#fffdf0', '#fffbdd', '#ffe37a', '#ffcbd7']);
          const r = rand(1.8, 3.9);
          for (let k = 0; k < 5; k++) {
            const a = k * 2 * PI / 5;
            oval(u + r * cos(a), v + r * sin(a), r, r * .74, color, a);
          }
          oval(u, v, r * .59, r * .59, '#efa226');
        }
      }
      c = previous;
      return sprite;
    }
    const grass = [];
    const palettes = autumn ? [
      ['#bf6521','#f7992e','#ffc954','#ffdc83'],
      ['#a04425','#bc5826','#dd8b31','#f5bb4e'],
      ['#56293b','#85302a','#b65929','#eca039']
    ] : summer ? [
      ['#298248','#74b832','#8bd740','#cde56e'],
      ['#116445','#238137','#4eab36','#82bf29'],
      ['#0a4c46','#176448','#258337','#5bad36']
    ] : [
      ['#74ac3e', '#97c849', '#c5dc55', '#e4ec83'],
      ['#347c45', '#4e9a39', '#75b539', '#b6d749'],
      ['#155b46', '#277644', '#4a9435', '#96c740']
    ];
    palettes.forEach((palette, layer) => {
      const sprites = Array.from({ length: 16 }, () => tuft(palette));
      for (let x = -20; x < w + 20; x += rand(8, 18)) {
        const ground = meadow(x) + 40;
        const y = ground + (H + 52 - ground) * (layer + rand(0, 1)) / 3;
        const height = rand(.56, .91) + layer * .19 + .13 * sin(x * .042);
        grass.push({ sprite: pick(sprites), x, y, height, phase: rand(0, 6.28), lag: layer * .36 });
      }
    });

    function swayGrass(t, wind) {
      c.save();
      for (const { sprite, x, y, height, phase, lag } of grass) {
        const gust = .1 * wind + .14 * sin(1.92*t - x*.011 - lag) + .055 * sin(2.8*t - x*.027 + phase);
        // The shear leaves the base fixed, with greatest travel at the blade tips.
        c.setTransform(scale, 0, -gust * height * scale, (1 - .36 * gust * gust) * height * scale, x * scale, y * scale);
        c.drawImage(sprite, -90, -148, 180, 148);
      }
      c.restore();
    }

    // Draw branches with tapering tips and a broken rim of reflected light.
    const framing = min(1.35, w / 1850);
    function wood(x, y, a, b, u, v, radius) {
      for (let i = 0; i < 40; i++) {
        const t = i / 40, p = 1 - t;
        const px = p*p*x + 2*t*p*a + t*t*u, py = p*p*y + 2*t*p*b + t*t*v;
        const dx = (p*(a-x) + t*(u-a)) / 20, dy = (p*(b-y) + t*(v-b)) / 20;
        const r = radius * (.073 + .927 * p);
        curve(px, py, px + dx * .5, py + dy * .5, px + dx, py + dy, r, '#453644');
        curve(px, py - r * .27, px + dx * .5, py + dy * .5 - r * .27, px + dx, py + dy - r * .27, r * .25, pick(['#895458','#a66e62','#673d47']));
      }
    }
    c.lineCap = 'round';
    c.save();
    c.translate(w, 0);
    c.scale(framing, min(1, .55 + framing * .45));
    wood(46, 425, -187, 65, -854, 74, 88);
    wood(-72, 276, -255, 161, -441, 372, 27);
    wood(-241, 177, -372, 115, -424, -24, 21);
    wood(-394, 131, -502, 110, -651, 226, 16);
    wood(-7, 331, -59, 362, -124, 508, 21);
    c.restore();

    if (!spring) {
      c.save();
      c.scale(framing, .82);
      wood(-32, 390, 83, 74, 602, 22, 63);
      wood(85, 220, 162, 129, 342, 253, 18);
      wood(38, 281, 61, 350, 89, 481, 19);
      c.restore();
    }

    // Cache each cherry spray separately so that entire twigs move around their joints.
    const sprays = [];
    function blossom(x, y, size, tint) {
      const tilt = rand(0, 6);
      for (let j = 0; j < 5; j++) {
        const angle = tilt + j * 2 * PI / 5;
        const dx = cos(angle), dy = sin(angle);
        oval(x + dx * size * .53, y + dy * size * .53, size * .61, size * .44, tint, angle);
        oval(x + dx * size * .29, y + dy * size * .29, size * .32, size * .22, '#fa7b9a85', angle);
      }
      oval(x, y, size * .19, size * .19, '#dc526d');
      if (size > 7) for (let k = 0; k < 6; k++) {
        const u = x + cos(k) * size * .41, v = y + sin(k) * size * .41;
        curve(x, y, x, y, u, v, .6, '#fff4d4');
        oval(u, v, .86, .86, '#ffde79');
      }
    }
    const cherryScale = min(1.15, .56 + framing * .44);
    function spray(x, y, size, left = false) {
      const sprite = document.createElement('canvas');
      const s = size * cherryScale;
      sprite.width = sprite.height = Math.ceil(304 * scale * s);
      const original = c;
      c = sprite.getContext('2d');
      c.scale(scale * s, scale * s);
      c.translate(152, 152);
      c.lineCap = 'round';
      if (!spring) foliage();
      else for (let i = 0; i < 14; i++) {
        const a = rand(0, 2 * PI), d = rand(28, 112), u = d * cos(a), v = d * sin(a) * .78;
        curve(0, 0, u * .73, v * .37, u, v, rand(1, 3), '#693947');
        for (let j = 0; j < 5; j++) {
          const angle = PI / 2 - a + rand(-1.5, 1.5);
          blade(u, v, rand(14, 39), angle, pick(['#52691e','#90a431','#c4cf42','#75893f']), .33);
        }
        for (let j = 0; j < 27; j++) {
          const bx = u + rand(-29, 26), by = v + rand(-27, 23);
          const color = j < 11 ? pick(['#ae4e6d','#ce6288','#e57996']) : pick(['#f29eb9','#ffbacb','#ffd1d3']);
          oval(bx, by, rand(3, 12), rand(3, 7), color, rand(0, PI));
        }
        for (let j = 0; j < 11; j++) {
          blossom(u + rand(-34, 18), v + rand(-34, 14), rand(4, 13), pick(['#fff6eb','#ffdaeb','#ffe9ee','#ffbccd']));
        }
      }
      c = original;
      sprays.push({ sprite, x: left ? x * framing : w + x * framing, y: y * (left ? .82 : min(1, .55 + framing * .45)), s, phase: rand(0, 6) });
    }
    for (const [x, y, size] of [
      [-800, 63, .8], [-697, 18, 1.15], [-570, 52, 1.22], [-619, 185, .64],
      [-485, 111, .87], [-408, 12, 1.19], [-292, 53, 1.26], [-113, 55, 1.57],
      [-12, 153, 1.21], [-235, 163, .84], [-335, 245, .54], [-428, 331, .57],
      [-284, 299, .81], [-52, 405, .9], [-118, 499, .47], [-61, 244, .7]
    ]) spray(x, y, size);

    if (!spring) {
      for (const [x, y, size] of [
        [41,73,1.56],[199,50,1.26],[356,53,1.22],[490,16,.91],[584,27,.69],
        [121,184,1.01],[264,214,.76],[340,239,.54],[22,322,1.05],[82,452,.68]
      ]) spray(x, y, size, true);
    }

    // Willow leaves follow the tangent of a bending stem. The tips move the most.
    const willows = [];
    for (let i = 0; spring && i < 40; i++) {
      const x = rand(-45, w * .265);
      const length = (1 - x / (w * .38)) * rand(285, 800) * (portrait ? .78 : 1);
      const leaves = [];
      const tone = i < 18 ? ['#9ebb3a', '#c7da43', '#deed6a', '#84ac32'] : ['#538b32', '#397447', '#80b739', '#b1d444'];
      for (let y = 12; y < length; y += rand(8, 19)) {
        leaves.push({ y, len: rand(26, 67) * cherryScale, angle: (rand() < .5 ? 1 : -1) * rand(.21, 1.04), color: pick(tone) });
      }
      willows.push({ x, length, leaves, phase: rand(0, 6), slope: rand(-.24, portrait ? 0 : .12) });
    }
    if (!autumn) {
      glow(sun, 212, 180, '#fffcecdb');
      glow(sun, 212, 78, '#ffffefef');
      glow(sun, 212, 37, '#ffffff');
    }
    for (let i = 0; i < 45; i++) {
      oval(rand(0, w * .27), rand(0, 550), rand(2, 7), rand(2, 7), '#fffbc95e');
    }
    const petals = Array.from({ length: summer ? 0 : portrait ? 22 : 47 }, () => ({
      x: rand(0, w + 220), y: rand(0, 1240), r: rand(3, 11) * min(1, cherryScale),
      speed: rand(18, 53), phase: rand(0, 6), tint: pick(autumn ? ginkgoColors : ['#ffc5d4','#fff4f1','#ffb4cd','#ffdfef'])
    }));
    const lights = Array.from({ length: 190 }, () => ({
      x: sun + rand(-1, 1) * rand(40, 550), y: rand(714, 1018),
      r: rand(1, 5), phase: rand(0, 6), rate: rand(.8, 2.2)
    }));
    c = motion.getContext('2d');
    c.scale(scale, scale);
    return function paint(t) {
      c.clearRect(0, 0, w, H);
      const wind = breeze(t);
      for (const { x, y, r, phase, rate } of lights) {
        if (y > meadow(x) - 42 || (x < w * .24 && y < 817)) continue;
        const a = sin(phase + t * rate);
        if (a < .3) continue;
        c.globalAlpha = a * a;
        const u = x + 9 * cos(t * .7 + phase);
        oval(u, y, r * 2.1, r * .48, '#ffffed');
        if (a > .9) oval(u, y, r * .34, r * 1.3, '#fffde6');
      }
      c.globalAlpha = 1;
      sail(t, wind);
      if (summer) dragonflies(t);
      if (autumn) birds(t);
      swayGrass(t, wind);
      for (const { x, length, leaves, phase, slope } of willows) {
        const sway = (wind * .048 + .033 * sin(t * 1.37 + phase)) * length;
        const bend = slope * length;
        curve(x, -24, x + bend, length / 2 - 24, x + bend + sway, length - 24, 1.5, '#698634');
        for (const leaf of leaves) {
          const d = leaf.y / length;
          const u = x + (2 - d) * d * bend + d*d*sway;
          const angle = leaf.angle + .15 * wind + .16 * sin(2.2*t - 5*d + phase);
          blade(u, leaf.y - 24, leaf.len, angle, leaf.color, .18);
        }
      }
      for (const { sprite, x, y, s, phase } of sprays) {
        c.save();
        c.translate(x + 4 * wind, y + 3 * sin(t * 1.4 + phase));
        c.rotate(.035 * wind + .038 * sin(t + phase));
        c.drawImage(sprite, -152*s, -152*s, 304*s, 304*s);
        c.restore();
      }
      for (const p of petals) {
        const a = p.phase + t * 1.4;
        const x = (p.x + t*p.speed*.84) % (w + 220) - 110 + 35 * sin(a * .68) + 16 * wind;
        const y = (p.y + t*p.speed) % 1240 - 80 + 11 * cos(a);
        if (autumn) ginkgo(x, y, p.r * 1.96, a*.7, p.tint, .24 + .76*Math.abs(sin(a)));
        else oval(x, y, p.r, p.r * (.12 + .42 * Math.abs(sin(a))), p.tint, a * .81);
      }
    };
  }

  // PJAX adds/removes the header without reloading the document.
  const seasons = ['spring', 'summer', 'autumn', 'winter'];
  const calendarSeason = () => seasons[Math.floor(((new Date().getMonth() + 10) % 12) / 3)];
  let chosenSeason;
  class SeasonLandscape extends HTMLElement {
    connectedCallback() {
      const background = document.createElement('canvas');
      const motion = document.createElement('canvas');
      background.setAttribute('aria-hidden', 'true');
      motion.setAttribute('aria-hidden', 'true');
      const controls = document.createElement('div');
      controls.className = 'season-picker';
      controls.setAttribute('role', 'group');
      controls.setAttribute('aria-label', '切换首页季节');
      this.replaceChildren(background, motion, controls);
      let season = chosenSeason || calendarSeason();
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      let overlay, fade;
      function endFade() {
        fade?.cancel();
        overlay?.remove();
        overlay = fade = null;
      }
      // Keep one composite of the outgoing scene, including any unfinished fade.
      function snapshot() {
        const canvas = document.createElement('canvas');
        canvas.setAttribute('aria-hidden', 'true');
        canvas.width = background.width;
        canvas.height = background.height;
        const ctx = canvas.getContext('2d', { alpha: false });
        ctx.drawImage(background, 0, 0);
        ctx.drawImage(motion, 0, 0);
        if (overlay) {
          ctx.globalAlpha = Number(getComputedStyle(overlay).opacity);
          ctx.drawImage(overlay, 0, 0, canvas.width, canvas.height);
        }
        return canvas;
      }
      const buttons = seasons.map((value, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = '春夏秋冬'[index];
        button.setAttribute('aria-label', button.textContent + '天');
        button.setAttribute('aria-pressed', String(value === season));
        button.onclick = () => {
          if (season === value) return;
          const previous = paint && visible && !reduced.matches ? snapshot() : null;
          endFade();
          chosenSeason = season = value;
          buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
          paint = null;
          resize();
          if (previous) {
            overlay = previous;
            controls.before(overlay);
            fade = overlay.animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 1050, easing: 'ease-in-out', fill: 'forwards'
            });
            fade.onfinish = () => {
              if (overlay === previous) endFade();
            };
          }
        };
        controls.append(button);
        return button;
      });
      let paint, frame, timer, visible = false, time = 0, last = 0;
      function animate(now) {
        if (now - last >= 1000 / 30 - 1) {
          time += min(.1, (now - last) / 1000);
          last = now;
          paint(time);
        }
        frame = requestAnimationFrame(animate);
      }
      function update() {
        cancelAnimationFrame(frame);
        if (reduced.matches || !visible || document.hidden) endFade();
        if (!paint || !visible || document.hidden) return;
        paint(time);
        if (!reduced.matches) frame = requestAnimationFrame(animate);
      }
      const resize = () => {
        const { clientWidth: width, clientHeight: height } = this;
        if (!width || !height) return;
        const density = min(max(1.25, devicePixelRatio), 3840 / width, 3840 / height,
          Math.sqrt(3840 * 2160 / (width * height)));
        const px = Math.round(width * density), py = Math.round(height * density);
        if (paint && background.width === px && background.height === py) return;
        for (const canvas of [background, motion]) {
          canvas.width = px;
          canvas.height = py;
        }
        paint = landscape(background, motion, px * H / py, py / H, season);
        update();
      };
      const observer = new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(resize, paint ? 180 : 0);
      });
      observer.observe(this);
      const viewport = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      });
      viewport.observe(this);
      reduced.addEventListener('change', update);
      document.addEventListener('visibilitychange', update);
      this.stop = () => {
        endFade();
        cancelAnimationFrame(frame);
        clearTimeout(timer);
        observer.disconnect();
        viewport.disconnect();
        reduced.removeEventListener('change', update);
        document.removeEventListener('visibilitychange', update);
      };
    }
    disconnectedCallback() {
      this.stop();
    }
  }
  customElements.define('season-landscape', SeasonLandscape);
})();
