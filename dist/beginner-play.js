import { crease, diamond, foldLine, lesson, panel, pointTo, tagged, turn } from './library-lessons.js';

const fanTip = [0, 1.5, 0];
const fanBottomTip = [0, -1.5, 0];
const fanShoulderY = 1.5 * (Math.SQRT2 - 1);
const fanShoulderX = 1.5 - fanShoulderY;
const fanBodyBottom = fanShoulderY - fanShoulderX;
const fanHandleBottom = [0, -.94, 0];
const across = (height, side, options) => foldLine([-1, height, 0], [1, height, 0], side, options);

function fanKiteSide(side) {
  return pointTo([side * 1.5, 0, 0], [0, fanShoulderY, 0], { tag: 'kite-' + side });
}

function fanWing(side) {
  return foldLine(
    [side * fanShoulderX, fanShoulderY, 0],
    [0, fanBodyBottom, 0],
    [0, fanShoulderY, 0],
    { select: tagged('kite-' + side), tag: 'wing-' + side },
  );
}

function fanTuckWing(side) {
  return foldLine(
    [side * fanShoulderX, .29, 0],
    [side * .52, fanBodyBottom, 0],
    [side * fanShoulderX, fanBodyBottom, 0],
    { select: tagged('wing-' + side), degrees: -180 },
  );
}

function fanHandleSide(side) {
  return foldLine(fanHandleBottom, [side * .15, -.04, 0], [side * .33, -.38, 0], {
    select: tagged('handle'),
    tag: 'handle-side-' + side,
  });
}

function fanSquash(side) {
  const fold = fanHandleSide(side);
  return (panels) => {
    const move = fold(panels);
    return (amount) => {
      const liftPortion = .4;
      const liftAngle = 75 / 180;
      if (amount <= liftPortion) return move(liftAngle * amount / liftPortion);
      const press = (amount - liftPortion) / (1 - liftPortion);
      return move(liftAngle + (1 - liftAngle) * press);
    };
  };
}

const festivalFan = lesson({
  id: 'festival-paper-fan',
  title: '盂兰盆节纸扇',
  category: '节日',
  duration: '8 分钟',
  color: '#a36bc8',
  backside: '#f2e5fb',
  description: '一张双色方纸，折出宽宽的扇面和细细的扇柄。',
  sources: [
    { name: 'The Japan Society · 折纸团扇', url: 'https://www.japansociety.org.uk/resource?resource=22' },
    { name: 'The Japan Society · 盂兰盆节活动包（第 8 页）', url: 'https://www.japansociety.org.uk/usercontent/705247f9f7a11a73753d8ab5838c722a/Obon-Activity-Pack.pdf' },
  ],
  setup: '拿一张一面有颜色、一面较浅的方纸。有颜色的一面朝上，让一个尖角指向自己。',
  view: { yaw: -.10, pitch: .16, zoom: 1.08 },
}, diamond, [
  ['压出中线', '把左尖角折到右尖角。沿折线压一下，再把纸打开，留下从上尖角到下尖角的中线。',
    crease(foldLine(fanBottomTip, fanTip, [-1.5, 0, 0]))],
  ['折成风筝形', '把靠近下尖角的两条斜边分别折到中线上。两个向内折的尖角应在同一高度。',
    fanKiteSide(-1), fanKiteSide(1)],
  ['打开两边的扇面', '捏住中线上刚折来的两个角。沿着从侧肩到中线的斜线，把左片向左下、右片向右下翻开。',
    fanWing(-1), fanWing(1)],
  ['把两侧小角藏到背后', '扇面下方左右各有一个多出的小角。沿斜线把它们往背面折，藏进扇面后面。',
    fanTuckWing(-1), fanTuckWing(1)],
  ['把长尖角向上折', '沿扇面下方的横线，把长尖角翻到正面。折好后，尖角在扇面的中线上。',
    across(-.32, fanBottomTip, { tag: 'raised-handle' })],
  ['反向折出扇柄', '在扇面底边上方一点，再压一道横折。把长尖角朝下折回，露出下面的扇柄。',
    across(-.04, [0, .8, 0], { select: tagged('raised-handle'), tag: 'handle' })],
  ['两侧压出细折痕', '从扇柄的尖端往上看。把下方两条斜边各往中间折一下，再打开，留下细长的折痕。',
    crease(fanHandleSide(-1)), crease(fanHandleSide(1))],
  ['压平扇柄两边', '沿刚才的折痕轻轻打开左右小纸片。让它们往里合，用手指压平，整理出窄扇柄。',
    fanSquash(-1), fanSquash(1)],
  ['收好顶部和柄尖', '把扇顶的小尖角向背面折，扇面就有了平平的边。再把扇柄末端短短一截折到背面。',
    across(1.08, fanTip, { degrees: -180 }),
    across(-.77, fanHandleBottom, { degrees: -180 })],
  ['整理扇面', '把每条边轻轻压平。捏住细扇柄试试看，也可以在宽扇面上画出自己的花纹。',
    turn([0, 0, 1], 12)],
]);

const starCenter = [-2.25, 0, 0];
const starRadius = .29;
const starFront = '#ea9f37';
const starBack = '#ffe0a7';
const twoPi = Math.PI * 2;
const starCorners = Array.from({ length: 5 }, (_value, index) => {
  const angle = Math.PI / 10 + index * twoPi / 5;
  return [starCenter[0] + starRadius * Math.cos(angle), starRadius * Math.sin(angle), 0];
});
const midpoint = (a, b) => a.map((value, index) => (value + b[index]) / 2);
const plus = (point, vector, amount) => point.map((value, index) => value + vector[index] * amount);
const starEdge = (index) => [starCorners[index], starCorners[(index + 1) % starCorners.length]];
const starPaper = (vertices, properties = {}) => panel(vertices, {
  color: starFront,
  backColor: starBack,
  ...properties,
});

const openLoop = [
  [-2.50, -.21, .16], [-2.79, .03, .16], [-2.72, .37, .10], [-2.39, .53, .06],
  [-2.04, .42, .04], [-1.87, .09, .01], [-2.00, -.17, -.02], [-2.39, -.13, -.08],
  [-2.36, -.32, .01], [2.76, -.32, .01],
];
const looseLengths = openLoop.map((point, index) => index ? Math.hypot(...point.map((value, axis) => value - openLoop[index - 1][axis])) : 0);
const foldedEnds = starEdge(4);
const stripWidth = Math.abs(foldedEnds[1][1] - foldedEnds[0][1]);
const stripLength = looseLengths.reduce((sum, length) => sum + length, 0);
const straightLine = looseLengths.map((_value, index) =>
  [looseLengths.slice(0, index + 1).reduce((sum, length) => sum + length, -stripLength / 2), 0, 0]);
const starStrip = [
  [-stripLength / 2, -stripWidth / 2, 0], [stripLength / 2, -stripWidth / 2, 0],
  [stripLength / 2, stripWidth / 2, 0], [-stripLength / 2, stripWidth / 2, 0],
];

function ribbon(centers) {
  const edges = centers.map((point, index) => {
    const before = centers[Math.max(index - 1, 0)];
    const after = centers[Math.min(index + 1, centers.length - 1)];
    const dx = after[0] - before[0], dy = after[1] - before[1];
    const length = Math.hypot(dx, dy) || 1;
    const width = [-dy / length, dx / length, 0];
    return [plus(point, width, -stripWidth / 2), plus(point, width, stripWidth / 2)];
  });
  return edges.slice(0, -1).map(([bottom, top], index) =>
    starPaper([bottom, edges[index + 1][0], edges[index + 1][1], top], { tone: index % 2 ? 1 : .98 }));
}

function morphRibbon(from, to, amount) {
  return ribbon(from.map((point, index) =>
    point.map((value, axis) => value + (to[index][axis] - value) * amount)));
}

function pentagonKnot(shortLength = .31) {
  const [first, second] = foldedEnds;
  const [shortFirst, shortSecond] = starEdge(2);
  const longDirection = [1, 0, 0];
  const shortDirection = [-.89, -.455, 0];
  const shortTipA = plus(shortFirst, shortDirection, shortLength);
  const shortTipB = plus(shortSecond, shortDirection, shortLength);
  const stemLength = 4.86;
  return [
    starPaper(starCorners, { tone: .96 }),
    starPaper([first, plus(first, longDirection, stemLength), plus(second, longDirection, stemLength), second], { tag: 'long-end' }),
    starPaper([shortFirst, shortTipA, shortTipB, shortSecond], { tag: 'short-end', tone: .88 }),
  ];
}

const closedLoop = [
  [-2.70, -.18, .10], [-2.56, -.18, .06], [-2.50, .12, .07], [-2.34, .25, .026],
  [-2.16, .23, .028], [-2.05, .031, .02], [-2.17, -.18, -.03], [-2.37, -.15, -.025],
  midpoint(...foldedEnds), [2.77, midpoint(...foldedEnds)[1], 0],
];

function foldLongEnd(panels) {
  const tail = panels.find((paper) => paper.tag === 'long-end');
  if (!tail) return () => panels;
  let best = null;
  for (let index = 0; index < starCorners.length; index += 1) {
    const [start, end] = starEdge(index);
    const dx = end[0] - start[0], dy = end[1] - start[1];
    const outside = (point) => dy * (point[0] - start[0]) - dx * (point[1] - start[1]);
    for (const point of tail.vertices) {
      const distance = outside(point);
      if (distance > .00001 && (!best || distance > best.distance)) best = { start, end, point, distance };
    }
  }
  if (!best) return () => panels;
  const move = foldLine(best.start, best.end, best.point, {
    select: tagged('long-end'),
    tag: 'moving-end',
  })(panels);
  return (amount) => move(amount).map((paper) => {
    if (paper.tag === 'long-end') return { ...paper, tag: 'wrapped' };
    if (paper.tag === 'moving-end') return { ...paper, tag: 'long-end' };
    return paper;
  });
}

function tuckStarEnd(panels) {
  const foldUnder = foldLongEnd(panels);
  return (amount) => {
    if (amount === 1) return [starPaper(starCorners)];
    return foldUnder(amount).map((paper) => paper.tag === 'long-end' ? {
      ...paper, vertices: paper.vertices.map(([x, y, z]) => [x, y, z - .13 * amount]),
    } : paper);
  };
}

function inflateStar(pinchAmount) {
  const facets = [];
  const raised = .16 * pinchAmount;
  const rim = starCorners.flatMap((point, index) => {
    const edgeMiddle = midpoint(point, starCorners[(index + 1) % starCorners.length]);
    const amount = Math.max(0, Math.min(1, pinchAmount * 5 - index));
    return [point, plus(edgeMiddle, edgeMiddle.map((value, axis) => starCenter[axis] - value), .35 * amount)];
  });
  for (const side of [-1, 1]) {
    for (let index = 0; index < rim.length; index += 1) {
      const a = rim[index], b = rim[(index + 1) % rim.length];
      facets.push(starPaper(
        [[starCenter[0], starCenter[1], side * raised], ...(side > 0 ? [a, b] : [b, a])],
        { tone: index % 2 ? 1.03 : .94 },
      ));
    }
  }
  return facets;
}

function starMagnified(pose, desiredZoom) {
  const extents = [0, 1, 2].map((axis) => {
    const coordinates = pose.vertices.map((point) => point[axis]);
    return Math.max(...coordinates) - Math.min(...coordinates);
  });
  const zoom = Math.min(desiredZoom, Math.max(1, 5.7 / Math.max(...extents)));
  return { ...pose, vertices: pose.vertices.map((point) => point.map((value, axis) =>
    starCenter[axis] + (value - starCenter[axis]) * zoom)) };
}

const tinyStar = lesson({
  id: 'lucky-star',
  title: '幸运星',
  category: '节日',
  duration: '6 分钟',
  material: '约 1.5 × 30 厘米的细纸条',
  color: starFront,
  backside: starBack,
  description: '用一根细纸条打结、绕边，最后捏出鼓鼓的五角星。',
  source: { name: 'Origami Spirit · Leyla Torres', url: 'https://www.origamispirit.com/2014/11/lucky-star-and-lucky-cat/' },
  setup: '找一根约 1.5 厘米宽、30 厘米长的彩色纸条。把它横放，小星星会从左边开始。',
  view: { yaw: -.05, pitch: .20, zoom: 1.16 },
}, starStrip, [
  ['绕一个松圈', '把纸条左端弯成小圈，右边留出长长的一段。把短头从圈里穿过去，先别拉紧。',
    () => (amount) => morphRibbon(straightLine, openLoop, amount)],
  ['拉成五边形结', '分别捏住两头，轻轻拉紧。把边缘理出五个角，再用指腹按平一点。',
    () => (amount) => amount === 1 ? pentagonKnot() : morphRibbon(openLoop, closedLoop, amount)],
  ['把短头收进去', '把露在外面的短头向五边形里面折，压进纸层下。现在只剩一根长头。',
    foldLine(...starEdge(2), [-2.62, -.2, 0], { select: tagged('short-end'), behind: true })],
  ['先绕几道边', '把长头贴着五边形自然折过去。每次让纸边和下面的边对齐，继续沿下一条边折。',
    foldLongEnd, foldLongEnd, foldLongEnd, foldLongEnd],
  ['继续绕好纸条', '保持五边形的边整整齐齐，接着沿长头自然伸出的方向折，直到只剩一小段。',
    foldLongEnd, foldLongEnd, foldLongEnd, foldLongEnd, foldLongEnd, foldLongEnd, foldLongEnd],
  ['把末端塞入纸缝', '把最后一小截顺着边折回来，塞进最外层下面的小缝里，让五边形不会散开。',
    tuckStarEnd],
  ['按边捏出五角星', '用指尖轻轻按每条边的中点，一次按一条。五条边都凹进去时，五个尖角就露出来了。',
    () => inflateStar],
]);

// Magnify the knot as the loose tail gets shorter so the tucked edge and five pinches are easy to see.
const starZoomByStage = [1, 1, 1, 1, 1, 3.2, 4.8, 4.8];
const magnifiedStages = tinyStar.poses.map((pose, index) => {
  const fromZoom = starZoomByStage[index - 1] ?? 1;
  const toZoom = starZoomByStage[index];
  if (fromZoom === 1 && toZoom === 1) return pose;
  const enlarged = starMagnified(pose, toZoom);
  if (pose.transition) {
    enlarged.transition = (amount) => starMagnified(pose.transition(amount), fromZoom + (toZoom - fromZoom) * amount);
  }
  return enlarged;
});
const luckyStar = { ...tinyStar, poses: magnifiedStages };

export const beginnerPlay = [festivalFan, luckyStar];
