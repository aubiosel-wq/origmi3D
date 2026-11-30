// Positions model the folding method. Reference links point to the original teaching material.
const squarePaper = '正方形彩纸';
const R = 1.5;
const top = [0, R, 0], bottom = [0, -R, 0];
const left = [-R, 0, 0], right = [R, 0, 0];
const center = [0, 0, 0];
const diamond = [left, bottom, right, top];
const square = [[-1.1, -1.1, 0], [1.1, -1.1, 0], [1.1, 1.1, 0], [-1.1, 1.1, 0]];
const EPSILON = .000001;

export { crease, diamond, foldLine, lesson, panel, pointTo, square, tagged, turn };

function panel(vertices, properties = {}) {
  return { vertices, ...properties };
}

function lerp(a, b, t) {
  return a.map((value, index) => value + (b[index] - value) * t);
}

function mirror(point) {
  return [-point[0], point[1], point[2]];
}

function rotate(point, origin, axis, radians) {
  const [x, y, z] = point.map((value, index) => value - origin[index]);
  const [u, v, w] = axis;
  const dot = x * u + y * v + z * w;
  const cross = [v * z - w * y, w * x - u * z, u * y - v * x];
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  return [x, y, z].map((value, index) =>
    origin[index] + value * cosine + cross[index] * sine + axis[index] * dot * (1 - cosine));
}

function clip(vertices, distance, half) {
  const nextVertices = [];
  vertices.forEach((point, index) => {
    const next = vertices[(index + 1) % vertices.length];
    const start = half * distance(point);
    const end = half * distance(next);
    if (start >= -EPSILON) nextVertices.push(point);
    if (start * end < 0 && Math.abs(start) > EPSILON && Math.abs(end) > EPSILON) {
      nextVertices.push(lerp(point, next, start / (start - end)));
    }
  });
  return nextVertices;
}

function foldLine(start, end, side, options = {}) {
  const direction = end.map((value, index) => value - start[index]);
  const length = Math.hypot(...direction);
  const axis = direction.map((value) => value / length);
  const distance = ([x, y]) => axis[0] * (y - start[1]) - axis[1] * (x - start[0]);
  const half = Math.sign(distance(side));
  const degrees = options.degrees ?? 180;
  return (panels) => {
    const fixed = [], loose = [];
    for (const paper of panels) {
      if (options.select && !options.select(paper)) {
        fixed.push(paper);
        continue;
      }
      // Entire coincident faces should appear only once.
      if (!paper.vertices.some((point) => half * distance(point) > EPSILON)) {
        fixed.push(paper);
        continue;
      }
      const stationary = clip(paper.vertices, distance, -half);
      const moving = clip(paper.vertices, distance, half);
      if (stationary.length >= 3) fixed.push({ ...paper, vertices: stationary });
      if (moving.length >= 3) loose.push({ ...paper, vertices: moving, tag: options.tag ?? paper.tag });
    }
    return (t) => {
      const angle = t * half * degrees * Math.PI / 180;
      const moving = loose.map((paper) => ({
        ...paper,
        vertices: paper.vertices.map((point) => rotate(point, start, axis, angle)),
      }));
      if (degrees < 0 || options.behind) return [...moving, ...fixed];
      if (t > .5) moving.reverse();
      return [...fixed, ...moving];
    };
  };
}

function pointTo(from, target, options = {}) {
  const midpoint = lerp(from, target, .5);
  const [dx, dy] = from.map((value, index) => value - target[index]);
  return foldLine(midpoint, [midpoint[0] - dy, midpoint[1] + dx, 0], from, options);
}

function crease(fold) {
  return (panels) => {
    const move = fold(panels);
    return (t) => move(1 - Math.abs(1 - 2 * t));
  };
}

function turn(axis, degrees) {
  const angle = degrees * Math.PI / 180;
  return (panels) => (t) => {
    const mapped = panels.map((paper) => ({
      ...paper,
      vertices: paper.vertices.map((point) => rotate(point, center, axis, t * angle)),
    }));
    if (axis[2] === 0 && t > .5) mapped.reverse();
    return mapped;
  };
}

function shapeTo(makePanels) {
  return (previous) => (t) => {
    const next = makePanels(t);
    if (t === 0) return previous;
    return next;
  };
}

function tagged(...tags) {
  return (paper) => tags.includes(paper.tag);
}

function viewPose(panels, backside, transition, stackLayers) {
  const vertices = [];
  const faces = panels.map(({ vertices: points, color, tone, backColor }, layer) => ({
    vertices: points.map((point) => vertices.push(point) - 1), color, tone,
    backColor: backColor ?? backside, layer: stackLayers ? layer : undefined,
  }));
  const edgeKey = (point) => point.map((value) => Math.round(value * 10000)).join(',');
  const edges = new Map();
  const creases = [];
  for (const face of faces) {
    face.vertices.forEach((start, index) => {
      const end = face.vertices[(index + 1) % face.vertices.length];
      const key = [edgeKey(vertices[start]), edgeKey(vertices[end])].sort().join('|');
      if (edges.get(key) === 1) creases.push([start, end]);
      edges.set(key, (edges.get(key) ?? 0) + 1);
    });
  }
  const planarStack = stackLayers && vertices.every((point) => Math.abs(point[2]) < .005);
  return { vertices, faces, creases, transition, planarStack };
}

function lesson(meta, sheet, stages) {
  const backside = meta.backside ?? meta.color;
  let current = [panel(sheet, { tag: 'base' })];
  const steps = [{
    title: '准备纸张',
    description: meta.setup ?? '准备一张正方形彩纸，转成菱形，让一个尖角朝向自己。',
  }];
  const poses = [viewPose(current, backside, undefined, meta.stackLayers)];
  for (const [title, description, ...movements] of stages) {
    const movementsAt = movements.map((move) => {
      const position = move(current);
      current = position(1);
      return position;
    });
    const transition = (t) => {
      const elapsed = t * movementsAt.length;
      const index = Math.min(movementsAt.length - 1, Math.floor(elapsed));
      return viewPose(movementsAt[index](elapsed - index), backside, undefined, meta.stackLayers);
    };
    poses.push(viewPose(current, backside, transition, meta.stackLayers));
    steps.push({ title, description, animationDuration: Math.max(1150, movements.length * 900) });
  }
  return {
    material: squarePaper, difficulty: '入门', view: { yaw: -.10, pitch: .16, zoom: 1.08 },
    ...meta, steps, poses,
  };
}

const diagrams = (slug) => ({ name: 'Origami Diagrams', url: 'https://origamidiagrams.com/diagrams/' + slug + '/' });
const origamiMe = (slug) => ({ name: 'Origami.me', url: 'https://origami.me/' + slug + '/' });
const kidsWeb = (page) => ({
  name: 'Kids Web Japan', url: 'https://web-japan.org/kidsweb/virtual/origami/exploring02' + page + '.html',
});

function dot(x, y, z, r) {
  return panel(Array.from({ length: 8 }, (_unused, i) => {
    const angle = i / 8 * Math.PI * 2;
    return [x + r * Math.cos(angle), y + r * Math.sin(angle), z];
  }), { color: '#4a2c36', backColor: '#4a2c36', tone: .92 });
}

const puppy = lesson({
  id: 'puppy', title: '小狗脸', category: '动物', duration: '3 分钟', color: '#d79454',
  description: '折出软软的耳朵，再给小狗画眼睛和鼻子。',
  source: kidsWeb('a'),
}, diamond, [
  ['折成倒三角', '把上尖角向下折，与下尖角对齐。让又长又直的一边留在上方。', pointTo(top, bottom)],
  ['垂下一只耳朵', '把右尖角向下斜折，让耳尖落到脸的右下方。', pointTo(right, [.86, -1.18, 0], { degrees: 173, tag: 'ear' })],
  ['折出另一只耳朵', '用同样的方法往下折左尖角，两只耳朵尽量一样长。', pointTo(left, [-.86, -1.18, 0], { degrees: 173, tag: 'ear' })],
  ['把下巴收好', '把最下面的尖角往背后折一小段，给小狗留出平平的下巴。',
    pointTo(bottom, [0, -1.03, 0], { degrees: -180, select: (paper) => paper.tag !== 'ear' })],
  ['画上五官', '在脸上画两个圆眼睛，靠近下巴画鼻子。你也可以加一条弯弯的嘴。',
    (panels) => (t) => t < .55 ? panels : [...panels,
      dot(-.31, -.46, .04, .067), dot(.31, -.46, .04, .067), dot(0, -.69, .045, .102),
    ]],
]);

const tulip = lesson({
  id: 'tulip', title: '郁金香花朵', category: '植物', duration: '3 分钟', color: '#ee648f',
  description: '三道折痕就能变出春天的花瓣，适合贴在贺卡上。',
  source: diagrams('tulip'),
}, diamond, [
  ['折出花朵底形', '把上尖角折到下尖角，手指沿着横边压一遍，留下倒三角形。', pointTo(top, bottom)],
  ['翻起右侧花瓣', '按住下面的尖角，把右角沿斜线向上折。花瓣尖要超过纸的水平边。', pointTo(right, [.85, .444, 0], { degrees: 177 })],
  ['添上左侧花瓣', '把左角也斜着向上折。花瓣微微向外张开时，郁金香就完成了。', pointTo(left, [-.85, .444, 0], { degrees: 177 })],
]);

const heart = lesson({
  id: 'heart', title: '爱心', category: '节日', duration: '4 分钟', color: '#e95a7b',
  description: '从一张方纸折出爱心，可以放在贺卡里送给家人。',
  source: diagrams('heart'),
}, diamond, [
  ['找到中间', '将左右尖角对齐，压出一条竖折痕，再把纸打开。', crease(pointTo(right, left))],
  ['折下上尖角', '让最上面的尖角碰到纸面中心，压平上边。', pointTo(top, center)],
  ['向上折底角', '把下尖角向上翻，尖角对准上方水平边的中点。', pointTo(bottom, [0, .75, 0])],
  ['折出两个半边', '先把右侧长边往上折，让边贴合中线，然后折左边。检查尖尖的心尖是不是在中间。',
    foldLine([0, -.375, 0], [.8, .425, 0], [1.2, -.2, 0]),
    foldLine([0, -.375, 0], [-.8, .425, 0], [-1.2, -.2, 0])],
  ['收好四个小尖角', '把左右最突出的角和上面两个小尖角向背后折一点，爱心轮廓就柔和了。',
    foldLine([-.83, 0, 0], [-.83, 1, 0], [-1.1, 0, 0], { degrees: -180 }),
    foldLine([.83, 0, 0], [.83, 1, 0], [1.1, 0, 0], { degrees: -180 }),
    foldLine([0, .91, 0], [1, .91, 0], [0, 1.2, 0], { degrees: -180 })],
]);

function cupShell(z) {
  const ll = [-.51, .03, .015], lr = [.51, .03, .015];
  const fl = [-.71, .77, .29 * z], fr = [.71, .77, .29 * z];
  const bl = [-.74, .77 + .18 * z, -.55 * z], br = [.74, .77 + .18 * z, -.55 * z];
  const foldTop = [0, .34, .36 * z];
  return [
    panel([lr, ll, bl, br], { tone: .87 }),
    panel([ll, fl, bl], { tone: .99 }),
    panel([lr, br, fr], { tone: .91 }),
    panel([ll, lr, fr, fl], { tone: 1.07 }),
    panel([fl, fr, foldTop], { tone: .91 }),
  ];
}

const paperCup = lesson({
  id: 'paper-cup', title: '折纸杯', category: '生活', duration: '4 分钟', color: '#37b9bb',
  description: '练习交叠和开口，做一个装小纸片的容器。',
  source: origamiMe('cup'), view: { yaw: -.18, pitch: .47, zoom: 1.06 },
}, diamond, [
  ['对折成三角', '把最下面的角抬起来，对准最上面的角。让三角形的长边在下面。', pointTo(bottom, top, { tag: 'front' })],
  ['把左角折向右边', '将左角翻向右斜边，试着让折过去的上边与底边平行。',
    pointTo(left, [.5, 1, 0], { tag: 'side' })],
  ['把右角压过去', '把右角折向对面，让两个角像双臂一样交叉。', pointTo(right, [-.5, 1, 0], { tag: 'side' })],
  ['折下两片杯口', '只拿起前面一层顶角，向下折过交叉边。把另一片顶角向背后折。',
    pointTo(top, [0, .48, 0], { select: tagged('front') }),
    pointTo(top, [0, .48, 0], { degrees: -180, select: tagged('base') })],
  ['撑开小杯子', '用拇指轻轻分开顶端两层，边捏边撑开。可以先用纸屑试试小杯子的大小。',
    shapeTo((t) => cupShell(t))],
]);

function planeShell(progress) {
  const nose = [0, 1.67, .04], root = [0, -1.67, -.10], grip = [0, -1.67, -.48];
  const forwardR = [.22, -.14, .09], backR = [.21, -1.67, -.02];
  const forwardL = mirror(forwardR), backL = mirror(backR);
  const angle = (1 - progress) * Math.PI * .48;
  const wing = [
    [1.19 * Math.cos(angle), -1.60, -.15 + .91 * Math.sin(angle)],
    [.87 * Math.cos(angle), -.72, -.035 + .73 * Math.sin(angle)],
  ];
  const surfaces = [
    panel([nose, grip, root, backR, forwardR], { tone: .81 }),
    panel([nose, forwardL, backL, root, grip], { tone: .89 }),
    panel([nose, forwardR, ...wing.slice().reverse(), backR], { tone: 1.08 }),
    panel([nose, backL, ...wing.map(mirror), forwardL], { tone: .98 }),
    panel([nose, forwardL, forwardR], { tone: 1.13 }),
  ];
  return turn([0, 0, 1], 35)(surfaces)(progress);
}

const planePaper = [[-1.14, -1.67, 0], [1.14, -1.67, 0], [1.14, 1.67, 0], [-1.14, 1.67, 0]];
const plane = lesson({
  id: 'paper-airplane', title: '尖头纸飞机', category: '交通', duration: '5 分钟', color: '#5a8ded',
  material: 'A4 长方形纸', setup: '用一张长方形纸，竖放在桌上，短边朝自己。',
  description: '压好飞机的尖头和两翼，再观察它怎么滑翔。',
  source: { name: '史密森尼航空航天博物馆', url: 'https://howthingsfly.si.edu/sites/default/files/paper-airplane/NASM_paper_plane_printout_b1p8i8.pdf' },
  view: { yaw: -.38, pitch: .36, zoom: 1.02, thumbnailFit: .72 },
}, planePaper, [
  ['先压出中线', '左长边与右长边对齐，压平，摊开后中间留下竖折痕。',
    crease(pointTo([1.14, 0, 0], [-1.14, 0, 0]))],
  ['折进顶部两角', '把上方左右两个角分别折向中线，在上面合出一个尖角。',
    pointTo([1.14, 1.67, 0], [0, .53, 0]), pointTo([-1.14, 1.67, 0], [0, .53, 0])],
  ['再次收窄机头', '把两条斜边再折到中线，机头这次会更细、更尖。',
    foldLine([0, 1.67, 0], [1.14, -1.08, 0], [1.14, 0, 0]),
    foldLine([0, 1.67, 0], [-1.14, -1.08, 0], [-1.14, 0, 0])],
  ['对合机身', '沿最早的中线把纸向后合起来，两边的折层对齐。',
    foldLine([0, -1.67, 0], [0, 1.67, 0], [1.14, 0, 0], { degrees: -180 })],
  ['放下两侧机翼', '从机头到机尾各压一条斜线，把两侧的翼向下折，然后轻轻撑开到同一高度。',
    shapeTo((t) => planeShell(t))],
]);

function hatShell(opening) {
  const ll = [-.92, -.58, .21 * opening], rr = [.92, -.58, .21 * opening];
  const peak = [0, .88, .03], front = [0, .12, .32 * opening], back = [0, -.51, -.64 * opening];
  const sl = [-.70, .30, .06], sr = [.70, .30, .06];
  const hl = [-1.11, .60, .12], hr = [1.11, .60, .12];
  const hornLeft = [-.34, .54, .18], hornRight = [.34, .54, .18];
  const brimLeft = [-.78, -.31, .28 * opening], brimRight = [.78, -.31, .28 * opening];
  return [
    panel([ll, back, peak, sl], { tone: .81 }),
    panel([back, rr, sr, peak], { tone: .87 }),
    panel([ll, sl, peak, front], { tone: .99 }),
    panel([front, peak, sr, rr], { tone: 1.10 }),
    panel([sl, hl, hornLeft], { tone: 1.16 }),
    panel([hornRight, hr, sr], { tone: 1.06 }),
    panel([ll, rr, brimRight, brimLeft], { tone: .78 }),
  ];
}

const samuraiHat = lesson({
  id: 'samurai-hat', title: '武士帽', category: '玩具', difficulty: '进阶', duration: '6 分钟',
  color: '#6577c9', description: '折起两只小角和帽檐，让扁扁的纸能撑开。',
  source: kidsWeb('e'), view: { yaw: -.22, pitch: .30, zoom: 1.12 },
}, diamond, [
  ['先折一个三角形', '把纸的上尖角拉到下尖角，压平最长的一边。', pointTo(top, bottom, { tag: 'front' })],
  ['把两边放到中间', '把左右角各向下折，两个尖角到达三角形最下端，纸就变回菱形了。',
    pointTo(left, bottom, { tag: 'horn-l' }), pointTo(right, bottom, { tag: 'horn-r' })],
  ['把上层尖角折上去', '只拿前面能掀开的两个尖角，把它们向上折到菱形顶点。',
    pointTo(bottom, center, { select: tagged('horn-l', 'horn-r') })],
  ['把两只帽角向外翻', '捏住刚折上来的尖角，右尖角朝右外折，左尖角朝左外折。',
    pointTo(center, [-.97, -.26, 0], { select: tagged('horn-l') }),
    pointTo(center, [.97, -.26, 0], { select: tagged('horn-r') })],
  ['卷出帽檐', '取最下端前面的一层。先把角折起来，剩下的一小条再向上折。',
    pointTo(bottom, [0, -.57, 0], { select: tagged('front') }),
    pointTo([0, -1.035, 0], [0, -.72, 0], { select: tagged('front') })],
  ['撑开小帽子', '把背后剩下的三角折进帽里。分开底下两层，从里面撑出能戴的形状。',
    pointTo(bottom, [0, -.71, 0], { select: tagged('base'), degrees: -180 }),
    shapeTo(hatShell)],
]);

const bookmark = lesson({
  id: 'corner-bookmark', title: '三角书签', category: '生活', duration: '4 分钟', color: '#7e63df',
  backside: '#aa92ed', description: '用折口藏好纸角，做出能套在书页上的小口袋。',
  source: { name: '英国国家读写素养基金会', url: 'https://wordsforlife.org.uk/activities/make-an-origami-bookmark/' },
}, diamond, [
  ['先折出三角', '底角折到顶角，转到水平长边在下面。', pointTo(bottom, top, { tag: 'front' })],
  ['给右角做记号', '把右边的角折到上尖角，轻压折痕，再打开。', crease(pointTo(right, top))],
  ['给左角做记号', '左边的角也折到上尖角，再打开。等会儿还会用到这两道折痕。', crease(pointTo(left, top))],
  ['翻下前面的顶角', '只掀起前面一个顶角，向下折到长边中点，做出一个可以塞纸角的口袋。',
    pointTo(top, center, { select: tagged('front'), tag: 'pocket' })],
  ['把两侧纸角藏进去', '顺着前面的折痕把右角折上去，尖尖往口袋里塞。左角同样折，按平就能夹进书里。',
    pointTo(right, top, { select: tagged('base', 'front'), degrees: -180 }),
    pointTo(left, top, { select: tagged('base', 'front'), degrees: -180 })],
]);

function fortuneShell(amount) {
  const up = [0, .59, .40 * amount], down = [0, -.57, .40 * amount];
  const outer = [
    [0, 1.19, -.11], [1.13, 0, -.11], [0, -1.19, -.11], [-1.13, 0, -.11],
  ];
  const mouth = [
    [.48, .49, .50 * amount], [.49, -.48, .02], [-.48, -.49, .50 * amount], [-.49, .48, .02],
  ];
  return outer.flatMap((corner, index) => {
    const next = (index + 1) % 4, previous = (index + 3) % 4;
    const base = [0, 0, -.27 * amount];
    const peak = index < 2 ? up : down;
    return [
      panel([corner, mouth[index], peak, mouth[previous]], { tone: [1.05, .95, 1.12, .93][index] }),
      panel([corner, base, mouth[index]], { tone: .79 }),
      panel([mouth[index], peak, mouth[next], base], { tone: .88 }),
    ];
  });
}

const fortuneTeller = lesson({
  id: 'fortune-teller', title: '东南西北', category: '玩具', difficulty: '进阶', duration: '6 分钟',
  color: '#d986e2', description: '四个口袋套在手指上，可以和朋友一起玩猜题游戏。',
  source: origamiMe('fortune-teller'), view: { yaw: -.15, pitch: .39, zoom: 1.08 },
}, diamond, [
  ['找出纸张中心', '两对相反的尖角各对折一次。每次都打开，交叉的位置就是中心。',
    crease(pointTo(top, bottom)), crease(pointTo(left, right))],
  ['把四个角围到中间', '把上、下、左、右四个尖角分别折向中心，四个尖角轻轻相碰。',
    ...[top, right, bottom, left].map((corner) => pointTo(corner, center))],
  ['翻面，再收拢四角', '把纸翻面，让前面折好的部分朝下。背面的四个角也分别折到中间。',
    turn([0, 1, 0], 180), ...[[.75, .75, 0], [.75, -.75, 0], [-.75, -.75, 0], [-.75, .75, 0]]
      .map((corner) => pointTo(corner, center))],
  ['把纸折得灵活一点', '把小方块横着对折，打开；再竖着对折一次，打开。两个方向都要能活动。',
    crease(pointTo([.75, 0, 0], [-.75, 0, 0])), crease(pointTo([0, .75, 0], [0, -.75, 0]))],
  ['用指尖撑起四个口袋', '从底面把两个拇指和两个食指伸进四个纸口袋，再把四个尖角向中间拢。可以在里面写上题目。',
    shapeTo(fortuneShell)],
]);

function windmillShell(opening) {
  const initial = [[0, 0, 0], [.43, .42, .07], [1.31, .42, .09],
    [1.05, -.45, .10 + .38 * opening], [.42, -.45, 0]];
  const faces = [];
  for (let blade = 0; blade < 4; blade++) {
    const vertices = initial.map((point) => rotate(point, center, [0, 0, 1], Math.PI / 2 * blade));
    const [hub, neck, outer, tip, inside] = vertices;
    faces.push(panel([hub, neck, outer, tip], { tone: [1.15, .96, 1.08, .90][blade] }));
    faces.push(panel([hub, tip, inside], { tone: [.96, .84, .91, .99][blade] }));
  }
  return faces;
}

function windmillBase(progress) {
  const ll = [-.55, -.56, 0], lr = [.55, -.56, 0], ul = [-.55, .56, 0], ur = [.55, .56, 0];
  const aperture = .57 * progress;
  const tLeft = [-.55 - aperture, .96, .07], tRight = [.55 + aperture, .96, .07];
  const bLeft = [-.55 - aperture, -.96, .07], bRight = [.55 + aperture, -.96, .07];
  return [
    panel([ll, lr, ur, ul], { tone: .90 }),
    panel([ul, ur, tRight, tLeft], { tone: 1.10 }),
    panel([bLeft, bRight, lr, ll], { tone: 1.01 }),
    panel([tLeft, ul, [0, .79, .34 * progress]], { tone: .88 }),
    panel([lr, bRight, [0, -.79, .25 * progress]], { tone: .83 }),
  ];
}

const pinwheel = lesson({
  id: 'pinwheel', title: '纸风车', category: '玩具', difficulty: '进阶', duration: '8 分钟',
  color: '#41b9a0', description: '把压扁的口袋变成四片朝向一致的叶子。',
  source: origamiMe('pinwheel'),
  setup: '准备一张正方形彩纸，把四条边摆平，像一扇方窗户。',
  view: { yaw: -.16, pitch: .20, zoom: 1.08 },
}, square, [
  ['压出长长的中线', '让两条竖边碰在一起，压一条竖线，然后打开。',
    crease(pointTo([1.1, 0, 0], [-1.1, 0, 0]))],
  ['合上两扇纸门', '把左边和右边分别折到中线，让两条边刚好相遇。',
    pointTo([1.1, 0, 0], center), pointTo([-1.1, 0, 0], center)],
  ['给上下两端做记号', '把上边、下边分别向中间折好再打开，留下两条横线。',
    crease(pointTo([0, 1.1, 0], center)), crease(pointTo([0, -1.1, 0], center))],
  ['撑开两端，再压平', '从上端中间打开两层纸，同时把上边沿横折痕往下压。下端也这样做，纸的两头都变宽。',
    shapeTo(windmillBase)],
  ['展开风车的四片叶子', '把右上角向右翻、左下角向左翻，四片叶子就会绕着中心朝同一方向。轻轻捏开每片叶子的口袋。',
    shapeTo(windmillShell)],
]);

function waterbomb(progress) {
  const corners = square.map((position, index) => lerp(position, [
    [-1.1, -.65, .07], [1.1, -.65, .07], [1.1, -.65, -.07], [-1.1, -.65, -.07],
  ][index], progress));
  const midpoints = square.map((point, index) => lerp(
    lerp(point, square[(index + 1) % 4], .5),
    [[0, -.65, .07], [0, -.65, 0], [0, -.65, -.07], [0, -.65, 0]][index],
    progress));
  const angle = lerp(center, [0, .9, 0], progress);
  return corners.flatMap((corner, index) => [
    panel([corner, midpoints[index], angle], { tag: index < 2 ? 'front' : 'back', tone: index < 2 ? 1.05 : .9 }),
    panel([midpoints[(index + 3) % 4], corner, angle], { tag: index < 2 ? 'front' : 'back', tone: index < 2 ? .99 : .88 }),
  ]);
}

function butterflyShell(spread) {
  const head = [0, .38, .19], abdomen = [0, -.71, .15], heart = [0, -.18, .22];
  const leftUpper = [-1.29, .88, .55 * spread];
  const leftBend = [-.69, .10, .30 * spread];
  const leftLower = [-1.02, -.39, .45 * spread];
  const leftTrailing = [-.58, -.78, .42 * spread];
  const upperRoot = [-.26, -.01, .19];
  return [
    panel([head, leftUpper, leftBend, upperRoot], { tone: 1.14 }),
    panel([head, upperRoot, leftBend, leftLower, leftTrailing, abdomen], { tone: .92 }),
    panel([head, mirror(upperRoot), mirror(leftBend), mirror(leftUpper)], { tone: 1.04 }),
    panel([head, abdomen, mirror(leftTrailing), mirror(leftLower), mirror(leftBend), mirror(upperRoot)], { tone: 1 }),
    panel([head, heart, [-.19, -.13, .28]], { tone: .88 }),
    panel([head, [.19, -.13, .28], heart], { tone: 1.19 }),
  ];
}

const butterfly = lesson({
  id: 'butterfly', title: '蝴蝶', category: '动物', difficulty: '进阶', duration: '7 分钟',
  color: '#b66fe1', description: '合起水弹底形，扣住身体，再张开两对小翅膀。',
  source: diagrams('butterfly'),
  setup: '准备一张正方形纸，纸的边与桌沿平行。有颜色的一面先朝下。',
  view: { yaw: -.19, pitch: .26, zoom: 1.10 },
}, square, [
  ['压出两条斜线', '两对相反的角各对折，再打开。纸上会留下一只大大的斜十字。',
    crease(pointTo(square[0], square[2])), crease(pointTo(square[1], square[3]))],
  ['翻面，再折两条中线', '翻过纸张。左右边、上下边分别对折，压出折痕，再摊平。',
    turn([0, 1, 0], 180), crease(pointTo([1.1, 0, 0], [-1.1, 0, 0])), crease(pointTo([0, 1.1, 0], [0, -1.1, 0]))],
  ['收成水弹底形', '轻推左右边的中点，让它们往里面合。上半张纸随折痕落下来，压出带夹层的三角形。',
    shapeTo(waterbomb)],
  ['把前面两角折起来', '抓住前层的左右两个底角，分别向上折到顶点。背面的三角形不要动。',
    pointTo([-1.1, -.65, 0], [0, .9, 0], { select: tagged('front') }),
    pointTo([1.1, -.65, 0], [0, .9, 0], { select: tagged('front') })],
  ['用小尖角扣紧身体', '翻面，从背面把三角形的顶点往下翻，稍微露出一点尖。把露出的尖角折回来卡住纸边。',
    turn([0, 1, 0], 180),
    pointTo([0, .9, 0], [0, -.75, 0], { select: tagged('back') }),
    pointTo([0, -.75, 0], [0, -.42, 0], { select: tagged('back') })],
  ['让翅膀微微抬起', '翻回翅膀朝上的一面。沿中线轻捏蝴蝶身体，让两侧的翅膀弯成浅浅的 V。',
    turn([0, 1, 0], 180), shapeTo(butterflyShell)],
]);

export const libraryLessons = [
  plane, puppy, tulip, paperCup, heart, samuraiHat, bookmark, fortuneTeller, pinwheel, butterfly,
];
