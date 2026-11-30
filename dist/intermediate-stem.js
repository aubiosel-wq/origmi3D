import { crease, diamond, foldLine, lesson, pointTo, tagged, turn } from './library-lessons.js';

const [left, bottom, right, top] = diamond;
const radius = right[0];
const slope = Math.tan(Math.PI / 8);
const shoulder = [0, radius * slope, 0];
const bend = [-radius * slope ** 2, 0, 0];
const centerLine = [left, right];
const lowerWall = tagged('lower-wall');

function edgeToCenter(side, vertical) {
  return foldLine(side < 0 ? left : right, [0, vertical * shoulder[1], 0], vertical < 0 ? bottom : top);
}

function reverseStem(papers) {
  const lowerBend = [0, -shoulder[1], 0];
  const splitUpper = foldLine(bend, shoulder, right, { select: (paper) => !lowerWall(paper), degrees: 0, tag: 'upper-tip' });
  const splitLower = foldLine(bend, lowerBend, right, { select: lowerWall, degrees: 0, tag: 'lower-tip' });
  const patches = splitLower(splitUpper(papers)(0))(0);
  const upper = patches.filter((paper) => !tagged('lower-wall', 'upper-tip', 'lower-tip')(paper));
  const inside = patches.filter(tagged('upper-tip', 'lower-tip'));
  const lower = patches.filter(lowerWall).reverse();
  const ordered = [...upper, ...inside, ...lower];
  const run = -bend[0], rise = shoulder[1];

  return (progress) => {
    if (progress === 0) return papers;
    const half = Math.PI * progress / 2;
    const cosine = Math.cos(half), sine = Math.sin(half);
    // The inward point is equidistant from both hinges. The second solution
    // of its hinge-distance constraint gives the tip's reverse-fold angle.
    const tipAngle = 2 * Math.atan2(rise * sine, run);
    const tipX = Math.cos(tipAngle), tipZ = Math.sin(tipAngle);
    return ordered.map((paper) => {
      const back = tagged('lower-wall', 'lower-tip')(paper);
      const movingTip = tagged('upper-tip', 'lower-tip')(paper);
      const vertices = paper.vertices.map(([x, y]) => {
        const distance = Math.abs(y);
        const xFromBend = x - bend[0];
        const alongHinge = distance * run / rise;
        const nextX = movingTip ? (xFromBend - alongHinge) * tipX + alongHinge : xFromBend;
        const nextY = (back ? -1 : 1) * distance * cosine;
        const nextZ = distance * sine + (movingTip ? (xFromBend - alongHinge) * tipZ : 0);
        // Keep the upper half lying on the table throughout the reverse fold.
        return [bend[0] + nextX, nextY * cosine + nextZ * sine, nextZ * cosine - nextY * sine];
      });
      return { ...paper, vertices };
    });
  };
}

export const flowerStem = lesson({
  id: 'flower-stem', title: '花茎和尖叶片', category: '植物', difficulty: '进阶', duration: '7 分钟',
  color: '#d1e4a8', backside: '#61957a', stackLayers: true,
  material: '正方形薄彩纸', description: '把四条斜边折向中线，再把长尖角翻进纸层，折出花茎和叶片。',
  setup: '拿一张薄方纸，让想留在花茎外侧的绿色面朝下。转成菱形，让左右两个尖角对齐。',
  view: { yaw: -.12, pitch: .24, zoom: 1.07, thumbnailFit: 1 },
}, diamond, [
  ['压出横折痕', '把下面的尖角对准上面的尖角，压平后打开。左右尖角之间留下一条横折痕。',
    crease(foldLine(...centerLine, bottom))],
  ['把右下斜边折到中线', '捏住右下斜边，把它抬起，让它贴住横折痕的右半段。右尖角留在原位。',
    edgeToCenter(1, -1)],
  ['把右上斜边折到中线', '把右上斜边向下折，也对准横折痕。右边变成一个细尖角。', edgeToCenter(1, 1)],
  ['把左下斜边折到中线', '用同样的方法把左下斜边向上折，贴住横折痕的左半段。', edgeToCenter(-1, -1)],
  ['把左上斜边折到中线', '把左上斜边向下折。左右各有一个长尖角，整张纸变成窄窄的菱形。', edgeToCenter(-1, 1)],
  ['沿中线把纸合起来', '沿最早的横折痕把下半边向上合。所有下半边的纸层一起移动。',
    foldLine(...centerLine, bottom, { tag: 'lower-wall' })],
  ['给长尖角压一条斜线', '找到从顶角斜向左下的那条纸边，沿着它把右侧长尖角向左上折。压清楚，再把尖角打开。',
    crease(foldLine(bend, shoulder, right))],
  ['沿中线打开两半', '让前面那一半沿中线翻回桌面。四条边保持合拢，可以看见两道斜折痕在中线相遇。',
    foldLine(...centerLine, top, { select: lowerWall })],
  ['把花茎翻进纸层', '一边轻轻合拢两半，一边沿两条斜折痕把长尖角往内推，让它从左上方伸出。短一点的尖角留在外面当叶子。',
    reverseStem],
  ['把花茎转正', '把纸顺时针转一转，让花茎朝上。可以另折一朵平面郁金香，把花头摆在花茎尖旁边。',
    turn([0, 0, 1], -67.5)],
]);
