import { crease, foldLine, lesson, panel, pointTo, tagged, turn } from './library-lessons.js';

const center = [0, 0, 0];
const leftBase = [-.5, 0, 0];
const rightBase = [.5, 0, 0];
const headPoint = [0, .5, 0];
const sides = [-1, 1];
const startingSquare = [[-.5, -1, 0], [1.5, -1, 0], [1.5, 1, 0], [-.5, 1, 0]];
const bodyTag = 'frog-body';
const frontTag = 'frog-front';
const sideTag = (side) => 'frog-body-side-' + side;
const flapTag = (side) => 'frog-lower-flap-' + side;
const boatTag = (side) => 'frog-boat-pocket-' + side;
const backFootTag = (side) => 'frog-back-foot-' + side;
const bodyLayers = tagged(bodyTag, ...sides.map(sideTag));
const flapLayers = tagged(flapTag(0), ...sides.map(flapTag));
const across = (height, source, options) => foldLine([-.5, height, 0], [.5, height, 0], [0, source, 0], options);
const vertical = (x, source, options) => foldLine([x, -.5, 0], [x, .5, 0], [source, 0, 0], options);

function twoLayers(points, tag, tone) {
  return [
    panel([...points].reverse(), { tag, tone: tone * .92 }),
    panel(points, { tag, tone }),
  ];
}

// The side midpoints stay the same distance from the center and their two
// corners as the upper face rotates around the horizontal crease.
function collapseHead() {
  return (progress) => {
    const angle = Math.PI * progress;
    const sine = Math.sin(angle / 2);
    const cosine = Math.cos(angle / 2);
    const valleyDepth = sine * cosine / (1 + sine ** 2);
    const valleyOffset = -(sine ** 2) / (1 + sine ** 2);
    const valleyY = .5 + valleyOffset;
    const valleyX = .5 + valleyOffset;
    const topY = .5 + .5 * Math.cos(angle);
    const topZ = .5 * Math.sin(angle);
    const leftTop = [-.5, topY, topZ];
    const rightTop = [.5, topY, topZ];
    const leftValley = [-valleyX, valleyY, valleyDepth];
    const rightValley = [valleyX, valleyY, valleyDepth];
    return [
      ...twoLayers([[-.5, -1, 0], [.5, -1, 0], rightBase, leftBase], bodyTag, .93),
      ...twoLayers([leftBase, rightBase, headPoint], 'frog-head-support', .91),
      ...twoLayers([leftBase, headPoint, leftValley], 'frog-head-pleat', .85),
      ...twoLayers([leftValley, headPoint, leftTop], 'frog-head-pleat', .89),
      ...twoLayers([headPoint, rightBase, rightValley], 'frog-head-pleat', .85),
      ...twoLayers([headPoint, rightValley, rightTop], 'frog-head-pleat', .89),
      ...twoLayers([leftTop, headPoint, rightTop], frontTag, 1),
    ];
  };
}

function moveFrontFlap(side) {
  return [
    vertical(0, side, { select: tagged(frontTag), tag: 'frog-lifted-flap' }),
    vertical(side * .25, side, { select: tagged(bodyTag), tag: sideTag(side) }),
    vertical(0, -side, { select: tagged('frog-lifted-flap'), tag: frontTag }),
  ];
}

function raiseLowerFlap(papers) {
  const stationary = papers.filter((paper) => !bodyLayers(paper));
  const folds = [0, ...sides].map((side) => across(-.25, -.5, { tag: flapTag(side) })(
    papers.filter(tagged(side === 0 ? bodyTag : sideTag(side))),
  ));
  return (progress) => [...stationary, ...folds.flatMap((fold) => fold(progress))];
}

function precreasePocket(side) {
  return crease(foldLine([side * .25, -.25, 0], center, [side * .25, 0, 0], { select: flapLayers }));
}

// The two pocket triangles move together along their diagonal seam. One
// rotates out on the side crease while the other folds underneath it.
function openPocket(side) {
  const hinge = side * .25;
  const pocketCorner = [hinge, -.25, 0];
  const innerCorner = [0, -.25, 0];
  const creasePocket = foldLine(pocketCorner, center, innerCorner, { degrees: -180 });
  return (papers) => {
    const select = tagged(flapTag(side));
    const fixed = papers.filter((paper) => !select(paper));
    const squash = creasePocket(papers.filter(select));
    return (progress) => {
      const angle = side * Math.PI * progress;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const open = squash(progress).map((paper) => ({
        ...paper,
        tag: boatTag(side),
        vertices: paper.vertices.map(([x, y, z]) => [
          hinge + (x - hinge) * cosine + z * sine,
          y,
          z * cosine - (x - hinge) * sine,
        ]),
      }));
      return [...fixed, ...open];
    };
  };
}

function shapeFrontFoot(side) {
  return pointTo([side * .5, 0, 0], [side * .30, .40, 0], {
    select: tagged(frontTag, 'frog-head-pleat', 'frog-head-support'),
    tag: 'frog-front-foot',
    degrees: 170,
  });
}

function shapeBackFoot(side) {
  return pointTo([0, -.5, 0], [side * .42, -.28, 0], {
    select: tagged(backFootTag(side)),
    degrees: 170,
  });
}

function inkDot(x, y, radius, shade, depth) {
  const points = Array.from({ length: 12 }, (_, i) => {
    const angle = i * Math.PI / 6;
    return [x + radius * Math.cos(angle), y + radius * Math.sin(angle), depth];
  });
  return panel(points, { color: shade, backColor: '#6a9f55' });
}

function addEyes(papers) {
  const dots = sides.flatMap((side) => [
    inkDot(side * .105, .28, .047, '#f5d97f', .049),
    inkDot(side * .105 - .006, .282, .025, '#234531', .050),
  ]);
  return (progress) => [...papers, ...dots.slice(0, Math.floor(progress * dots.length))];
}

export const jumpingFrog = lesson({
  id: 'jumping-frog',
  title: '会跳的青蛙',
  category: '玩具',
  difficulty: '进阶',
  duration: '10 分钟',
  material: '正方形彩纸 ＋ 笔',
  color: '#6fae56',
  backside: '#afcf79',
  description: '折出四只小脚，再把纸折成弹簧，轻按背部就能让青蛙跳起来。',
  setup: '拿一张方形纸，四条边摆正。如果只有一面有颜色，先让浅色面朝上。再准备一支笔画眼睛。',
  view: { yaw: .10, pitch: .40, zoom: 1.15, fit: .81, thumbnailFit: .79 },
  source: {
    name: '英国自然历史博物馆',
    url: 'https://www.nhm.ac.uk/discover/how-to-make-an-origami-frog.html',
    format: '图文',
    language: '英文',
  },
}, startingSquare, [
  ['对折成长条', '把右边贴到左边，按紧中间的折痕。留下一张竖着的长方形。', vertical(.5, 1.5)],
  ['在上半张压出两条斜痕', '把上面的左角折到右边中点，压一下后打开。右角也折到左边中点，再打开。',
    crease(pointTo([-.5, 1, 0], rightBase)),
    crease(pointTo([.5, 1, 0], leftBase))],
  ['收拢两侧，压出三角头', '把纸翻面。捏住上半张左右边的中点，沿刚才的折痕向里推，再把上缘压下来。',
    turn([0, 1, 0], 180), collapseHead],
  ['把底边折到三角形下方', '捏住最下面的纸边，向上翻到三角形的底边。把下面新的横折痕压平。',
    across(-.5, -1, { select: tagged(bodyTag) })],
  ['把左边收向中线', '先把三角形左半边掀到右侧。把露出来的长纸边折到中线，再把三角形放回原位。',
    ...moveFrontFlap(-1)],
  ['把右边也收向中线', '掀开右边的三角片，把下面的右长边折到中线。放回三角片，让左右一样宽。',
    ...moveFrontFlap(1)],
  ['再把底部向上折', '把下面的短边再翻一次，让它碰到三角形下方。现在底下只留一段短短的纸。', raiseLowerFlap],
  ['压出两个口袋斜折痕', '捏住底部短纸上方的左右小角，分别斜折一次再打开。等一下会沿这两道折痕把纸撑开。',
    precreasePocket(-1), precreasePocket(1)],
  ['把底部撑成小船形', '从短纸的两侧轻轻伸进指尖，沿斜折痕向外拉。压平两端后，底部像一条小船。',
    openPocket(-1), openPocket(1)],
  ['把小船两角折向下方', '把小船的左尖角和右尖角都向下折，让两个尖角在中线上相碰。',
    ...sides.map((side) => foldLine([side * .25, -.25, 0], center, [side * .5, 0, 0], {
      select: tagged(boatTag(side)),
      tag: backFootTag(side),
    }))],
  ['折出两只前脚', '把三角头的左右尖角分别向上斜折。让两个脚尖朝斜上方，像两只小翅膀。',
    shapeFrontFoot(-1), shapeFrontFoot(1)],
  ['把两只后脚向外折', '把下方两个尖角分别向左右翻，给青蛙做出张开的后脚。',
    shapeBackFoot(-1), shapeBackFoot(1)],
  ['给青蛙折一个小弹簧', '把下半身沿中间向上折。再把刚折起的半边向下折回一段，让纸边形成两道相反的横折痕。',
    across(0, -.4, { tag: 'frog-spring' }),
    across(.13, .4, { select: tagged('frog-spring'), degrees: -165 })],
  ['翻回青蛙的正面', '把纸翻过去，让青蛙的背朝上。轻按靠近后脚的背部，再松开手指试跳。',
    turn([0, 1, 0], 180)],
  ['画上眼睛', '在前端画两只眼睛。你也可以给这只会跳的青蛙添上喜欢的斑点。', addEyes],
]);
