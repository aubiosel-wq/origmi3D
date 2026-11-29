import { crease, foldLine, lesson, panel, pointTo, tagged } from './library-lessons.js';

const halfBase = .5;
const sheet = [[-2, 0, 0], [0, -2, 0], [2, 0, 0], [0, 2, 0]];
const middle = [0, 0, 0];
const upright = Math.PI / 2;
const flat = Math.PI;
const epsilon = 1e-8;

const foldX = (x, direction) => foldLine([x, -1, 0], [x, 1, 0], [x + direction, 0, 0]);
const foldY = (y, direction) => foldLine([-1, y, 0], [1, y, 0], [0, y + direction, 0]);

const northCorner = pointTo(sheet[3], middle);
const southCorner = pointTo(sheet[1], middle);
const leftCorner = pointTo(sheet[0], middle, { tag: 'box-left-corner' });
const rightCorner = pointTo(sheet[2], middle, { tag: 'box-right-corner' });

function trimFace(vertices, distance) {
  const result = [];
  for (let index = 0; index < vertices.length; index += 1) {
    const point = vertices[index];
    const next = vertices[(index + 1) % vertices.length];
    const from = distance(point);
    const to = distance(next);
    if (from >= -epsilon) result.push(point);
    if (from * to < 0 && Math.abs(from) > epsilon && Math.abs(to) > epsilon) {
      const ratio = from / (from - to);
      result.push(point.map((value, axis) => value + (next[axis] - value) * ratio));
    }
  }
  return result;
}

function splitFaces(papers, distance) {
  return papers.flatMap((paper) => {
    if (!paper.vertices.some((point) => distance(point) > epsilon) ||
        !paper.vertices.some((point) => distance(point) < -epsilon)) return [paper];
    return [distance, (point) => -distance(point)]
      .map((side) => ({ ...paper, vertices: trimFace(paper.vertices, side) }))
      .filter(({ vertices }) => vertices.length >= 3);
  });
}

// The two opened end flaps leave a hexagon with a paper triangle folded over each long side.
const openPaper = [southCorner, northCorner].reduce((papers, fold) => fold(papers)(1), [panel(sheet)]);
const gridCreases = [
  ...[-3, -2, -1, 1, 2, 3].map((line) => ([x]) => x - line * halfBase),
  ...[-1, 1].map((line) => ([, y]) => y - line * halfBase),
  ([x, y]) => x + y,
  ([x, y]) => x - y,
];
const patches = gridCreases.reduce(splitFaces, openPaper);

function raiseLongWall([x, y], angle) {
  const height = Math.max(0, Math.abs(y) - halfBase);
  return height === 0
    ? [x, y, 0]
    : [x, Math.sign(y) * (halfBase + height * Math.cos(angle)), height * Math.sin(angle)];
}

function bendEnd([x, y], angle, rimFold) {
  const length = Math.abs(x);
  const span = Math.abs(y);
  const along = length - halfBase;
  const across = Math.max(0, span - halfBase);
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const cornerX = cosine / (1 + sine);
  const cornerY = -Math.sqrt(Math.max(0, 1 - cornerX ** 2));

  let movedX = halfBase + along * cosine;
  let movedY = y;
  let movedZ = along * sine;

  if (across > epsilon) {
    if (along < halfBase && across > along) {
      // Long-wall triangle. Its outer diagonal slides inwards as the end wall rises.
      movedX = halfBase + along * cornerX;
      movedY = Math.sign(y) * (halfBase + along * cornerY);
      movedZ = across;
    } else {
      // End-wall triangle and rim tab. Both use the same rigid gusset diagonal.
      movedX += across * (cornerX - cosine);
      movedY = Math.sign(y) * (halfBase + across * cornerY);
      movedZ += across * (1 - sine);
    }
  }

  if (rimFold > 0 && along > halfBase) {
    const cap = Math.min(along - halfBase, halfBase);
    const tip = Math.max(0, along - 2 * halfBase);
    const tipAngle = Math.min(rimFold, upright);
    movedX = halfBase - cap * Math.sin(rimFold) - tip * Math.sin(tipAngle);
    movedZ = halfBase + cap * Math.cos(rimFold) + tip * Math.cos(tipAngle);
  }

  return [Math.sign(x) * movedX, movedY, movedZ];
}

const openWalls = (previous) => (amount) => {
  if (amount === 0) return previous;
  const angle = flat - amount * upright;
  return patches.map((paper) => ({ ...paper, vertices: paper.vertices.map((point) => raiseLongWall(point, angle)) }));
};

function foldShortWall(side, otherIsClosed) {
  return (previous) => (amount) => {
    if (amount === 0) return previous;
    const wallAngle = upright * Math.min(1, amount / .44);
    const capAngle = flat * Math.max(0, (amount - .44) / .56);
    return patches.map((paper) => ({
      ...paper,
      vertices: paper.vertices.map((point) => {
        const x = point[0];
        if (Math.abs(x) <= halfBase + epsilon) return raiseLongWall(point, upright);
        if (Math.sign(x) === side) return bendEnd(point, wallAngle, capAngle);
        return otherIsClosed ? bendEnd(point, upright, flat) : raiseLongWall(point, upright);
      }),
    }));
  };
}

function cornerCrease(side, startsAtTop) {
  const from = [side * 3 * halfBase, startsAtTop ? halfBase : -halfBase, 0];
  const to = [side * halfBase, startsAtTop ? -halfBase : halfBase, 0];
  return crease(foldLine(from, to, [side * 2, 0, 0]));
}

export const giftBox = lesson({
  id: 'folded-gift-box',
  title: '礼物小盒',
  category: '生活',
  difficulty: '进阶',
  duration: '10 分钟',
  material: '一张正方形彩纸',
  color: '#e1f5fa',
  backside: '#56a5bc',
  description: '先压好折痕，再竖起四面盒壁。做好的小盒可以装下纸星星和小礼物。',
  setup: '准备一张约 15 厘米见方的纸。将颜色较浅的一面朝上，一个尖角朝向自己。',
  source: {
    name: 'The Japan Society',
    url: 'https://www.japansociety.org.uk/usercontent/33293f8e9afd734e54f80be06a086b41/OrigamiGiftBox.pdf',
  },
  view: { yaw: -.35, pitch: .52, zoom: 1.08, fit: .80, thumbnailFit: .84 },
}, sheet, [
  ['找出纸的中心', '把两对相对的纸边分别对齐，压一下就打开。两道折痕相交的地方就是中心。',
    crease(foldLine([-1, -1, 0], [1, 1, 0], [-2, 0, 0])),
    crease(foldLine([-1, 1, 0], [1, -1, 0], [2, 0, 0]))],
  ['四个尖角折向中心', '依次把下、上、左、右四个尖角折到中间。压平后，会看到一个更小的正方形。',
    southCorner, northCorner, leftCorner, rightCorner],
  ['压好左右盒壁的折痕', '把左边折到中线，压一下再打开。右边也这样做，留下两条竖折痕。',
    crease(foldX(-halfBase, -1)), crease(foldX(halfBase, 1))],
  ['压好另外两条折痕', '把上边和下边分别折到中线，每次压完就打开。这四条折痕围出盒底。',
    crease(foldY(halfBase, 1)), crease(foldY(-halfBase, -1))],
  ['打开左右两个尖角', '只打开左边和右边的三角形。上、下两个尖角继续留在中心。',
    pointTo(middle, sheet[0], { select: tagged('box-left-corner') }),
    pointTo(middle, sheet[2], { select: tagged('box-right-corner') })],
  ['沿折痕合成长条', '沿刚才的横折痕，把上、下两条长边折向中间。左右尖角仍然露在外面。',
    foldY(halfBase, 1), foldY(-halfBase, -1)],
  ['压下斜折痕再打开', '把左右两端沿画面里的斜线向下折，压清楚后打开。这些折痕会帮你收好盒角。',
    cornerCrease(-1, false), cornerCrease(1, false)],
  ['向上压另一组斜折痕', '现在把左右两端沿相反方向的两条斜线向上折，再放回原处。',
    cornerCrease(-1, true), cornerCrease(1, true)],
  ['把两条长边竖起来', '把上、下两片从中间抬起来，让它们像两面平行的墙。手指可以轻轻扶住盒底。',
    openWalls],
  ['收进左边的盒角', '抬起左端，同时沿斜折痕把两个角向里面捏。让长尖角跨过盒沿，沿内壁压到底面。',
    foldShortWall(-1, false)],
  ['收好右边并压平盒底', '右端也收进两个角，把尖角压到盒底。想做盒盖时，可以换一张边长约多 1 厘米的方纸，重复同样的折法，再倒扣到盒子上。',
    foldShortWall(1, true)],
]);
