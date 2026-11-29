import { crease, foldLine, lesson, panel, pointTo, tagged } from './library-lessons.js';

const halfWidth = 1.08;
const halfLength = 1.53;
const shoulderHeight = halfLength - 2 * halfWidth;
const noseHeight = shoulderHeight + halfWidth;
const paper = [[-halfWidth, -halfLength, 0], [halfWidth, -halfLength, 0], [halfWidth, halfLength, 0], [-halfWidth, halfLength, 0]];
const leftShoulder = [-halfWidth, shoulderHeight, 0];
const rightShoulder = [halfWidth, shoulderHeight, 0];
const nose = [0, noseHeight, 0];
const shoulderCenter = [0, shoulderHeight, 0];

function collapseNose() {
  return (progress) => {
    // Each side midpoint rotates around a diagonal. The top edge then follows
    // its circle about the centre so the triangular panels keep their lengths.
    const angle = Math.PI * progress;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const coverAngle = 2 * Math.atan2(1 - cosine, Math.SQRT2 * sine);
    const remaining = halfWidth * (1 + cosine) / 2;
    const sideHeight = shoulderHeight + remaining;
    const sideDepth = halfWidth * sine / Math.SQRT2;
    const coverHeight = noseHeight + halfWidth * Math.cos(coverAngle);
    const coverDepth = halfWidth * Math.sin(coverAngle);
    const leftSide = [-remaining, sideHeight, sideDepth];
    const rightSide = [remaining, sideHeight, sideDepth];
    const leftTop = [-halfWidth, coverHeight, coverDepth];
    const rightTop = [halfWidth, coverHeight, coverDepth];
    return [
      panel([paper[0], paper[1], rightShoulder, leftShoulder], { tone: .95 }),
      panel([leftShoulder, rightShoulder, nose]),
      panel([leftShoulder, nose, leftSide], { tone: .94 }),
      panel([leftSide, nose, leftTop], { tone: .92 }),
      panel([nose, rightShoulder, rightSide], { tone: .96 }),
      panel([nose, rightSide, rightTop], { tone: .93 }),
      panel([nose, rightTop, leftTop], { tag: 'cover', tone: 1.06 }),
    ];
  };
}

function raiseNoseCorner(side) {
  return pointTo([side * halfWidth, shoulderHeight, 0], nose, { select: tagged('cover'), tag: `corner-${side}` });
}

function latchAxis(side) {
  const angle = Math.PI * 3 / 8;
  return [shoulderCenter, [side * Math.cos(angle), shoulderHeight + Math.sin(angle), 0]];
}

function narrowNoseFlap(side) {
  return foldLine(...latchAxis(side), [side * halfWidth / 2, shoulderHeight + halfWidth / 2, 0], {
    select: tagged(`corner-${side}`), tag: `latch-${side}`,
  });
}

function slipFlapUnderNose(side) {
  return crease(foldLine(...latchAxis(side), [0, noseHeight, 0], {
    select: tagged(`latch-${side}`), degrees: 24,
  }));
}

const lockHeight = shoulderHeight + .72 * halfWidth;
const lockAxis = [[-1, lockHeight, 0], [1, lockHeight, 0]];
const wingAngle = Math.PI / 6;
const wingCenter = [[0, -halfLength, 0], [0, halfLength, 0]];

function winglet(side) {
  const distance = halfWidth * .78;
  const x = side * distance * Math.cos(wingAngle);
  const z = -distance * Math.sin(wingAngle);
  return foldLine([x, -halfLength, z], [x, shoulderHeight, z], [side * halfWidth, 0, 0], { degrees: 58 });
}

export const stealthGlider = lesson({
  id: 'stealth-glider', title: '宽翼滑翔机', category: '交通', difficulty: '进阶', duration: '9 分钟',
  material: 'A4 长方形纸', color: '#7175cf', backside: '#b5b6f4',
  description: '把交叉折痕收成机头，再折出微微翘起的宽机翼。',
  setup: '准备一张 A4 纸竖放在桌上，让长边在左右两侧。',
  view: { yaw: -.24, pitch: .28, zoom: 1.12, thumbnailFit: .79 },
}, paper, [
  ['压出第一条斜线', '把右上角斜着折到左边。让上边贴住左长边，压好折痕后打开。',
    crease(pointTo(paper[2], leftShoulder))],
  ['压出另一条斜线', '把左上角斜着折到右边，压平后打开。纸的上半部会出现一个大叉。',
    crease(pointTo(paper[3], rightShoulder))],
  ['把上半张纸收成三角形', '用手指捏住大叉左右两侧的纸边，朝中间推。同时放下顶边，沿斜折痕压成三角形。',
    collapseNose],
  ['把右角折向顶尖', '拿起三角形最上面一层的右底角，把它折到顶尖。底下的纸保持原位。',
    raiseNoseCorner(1)],
  ['把左角也折上去', '把同一层的左底角折到顶尖。左右两片在中线上碰齐。',
    raiseNoseCorner(-1)],
  ['把右小片折窄', '捏住右边小菱形的下斜边，把它折到中线上。新折痕从菱形底端向右上方伸出。',
    narrowNoseFlap(1)],
  ['把左小片也折窄', '把左边小菱形的下斜边也折到中线，检查两片是不是一样宽。',
    narrowNoseFlap(-1)],
  ['折下机头的小盖', '在尖尖机头下方压一道横线。把尖角向下折，让它盖住两边的小纸片。',
    foldLine(...lockAxis, nose, { degrees: 162, tag: 'nose-lock' })],
  ['把小纸片收进盖里', '轻轻抬起机头的小盖。把两片窄纸的尖端送到盖下面，再把入口压平。',
    slipFlapUnderNose(1), slipFlapUnderNose(-1),
    foldLine(...lockAxis, [0, shoulderHeight, 0], { select: tagged('nose-lock'), degrees: -18 })],
  ['把两翼合成浅浅的 V', '沿中线把两边往下弯一点。中间高，两边低，两翼之间留一个很宽的角。',
    foldLine(...wingCenter, rightShoulder, { degrees: -30 }),
    foldLine(...wingCenter, leftShoulder, { degrees: -30 })],
  ['翘起两侧翼尖', '在左右外侧各留一条窄纸边，沿长边方向向上翘一点。把两边调成一样高。',
    winglet(1), winglet(-1)],
]);
