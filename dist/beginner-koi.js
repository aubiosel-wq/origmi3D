import { crease, diamond, foldLine, lesson, panel, tagged, turn } from './library-lessons.js';

const coral = '#ed7667';
const paper = '#fff1dc';
const ink = '#643244';
const upperHalf = 'folded-upper-half';
const across = (y, side, options) => foldLine([-1, y, 0], [1, y, 0], [0, side, 0], options);
const along = (x, side, options) => foldLine([x, -1, 0], [x, 1, 0], [side, 0, 0], options);

function shapeMouth(side) {
  return foldLine([-1, side * .38, 0], [-.35, side * .5, 0], [-1, side * .49, 0], { degrees: -180 });
}

function taperTail(side) {
  return foldLine([.45, side * .5, 0], [1.5, 0, 0], [1, side * .48, 0], { degrees: -180 });
}

const turnTailUp = [[.72, 0, 0], [1.15, .16, 0], [1.5, 0, 0]];
const turnTailDown = [[1.04, .22, 0], [1.22, .17, 0], [1.31, .51, 0]];

function rotateAroundBody([x, y, z], angle) {
  return [x, y * Math.cos(angle) - z * Math.sin(angle), y * Math.sin(angle) + z * Math.cos(angle)];
}

function pocketFold(start, end, tip) {
  const liftBack = foldLine(start, end, tip);
  const tuckFront = foldLine(start, end, tip, { degrees: -180 });
  return (panels) => {
    const back = liftBack(panels.filter(tagged(upperHalf)));
    const front = tuckFront(panels.filter((face) => face.tag !== upperHalf));
    return (amount) => {
      const opening = Math.sin(Math.PI * amount) * .45;
      // Open the two skins about the long body seam as the tip moves into the pocket.
      return [
        ...back(amount).map((face) => ({ ...face, vertices: face.vertices.map((point) => rotateAroundBody(point, -opening)) })),
        ...front(amount).map((face) => ({ ...face, vertices: face.vertices.map((point) => rotateAroundBody(point, opening)) })),
      ];
    };
  };
}

function eye(x, y, size, color) {
  return panel(Array.from({ length: 18 }, (_, index) => {
    const angle = index / 18 * Math.PI * 2;
    return [x + Math.cos(angle) * size, y + Math.sin(angle) * size, .006];
  }), { color, backColor: color });
}

function scale(x, y) {
  const arc = Array.from({ length: 8 }, (_, index) => (index / 7 - .5) * Math.PI * .85);
  const path = (angles, r) => angles.map((angle) => [x + Math.cos(angle) * r, y + Math.sin(angle) * r, .005]);
  return panel([...path(arc, .057), ...path(arc.slice().reverse(), .049)], { color: ink, backColor: ink });
}

function addInk(panels) {
  const markings = [
    eye(-.61, .25, .068, paper),
    eye(-.60, .25, .045, ink),
    eye(-.617, .267, .013, '#fff8f0'),
    ...Array.from({ length: 5 }, (_, index) => [
      scale(-.42 + .19 * index, .34),
      scale(-.33 + .19 * index, .17),
    ]).flat(),
  ];
  return (amount) => [...panels, ...markings.slice(0, Math.floor(amount * markings.length))];
}

const model = lesson({
  id: 'koi-banner',
  title: '儿童节鲤鱼旗',
  category: '节日',
  duration: '10 分钟',
  material: '双色正方形彩纸 ＋ 笔',
  color: paper,
  backside: coral,
  setup: '拿一张浅色与彩色相间的方纸，把浅色面朝上，摆成菱形。最后可以用笔画上鱼眼和鱼鳞。',
  description: '折出长长的鱼身，再用两次口袋折做出弯弯的尾巴。',
  view: { yaw: -.06, pitch: .12, zoom: 1.13, fit: .76, thumbnailFit: .84 },
  sources: [
    { name: 'The Japan Society · 儿童节活动', url: 'https://www.japansociety.org.uk/resource?resource=10' },
    { name: 'The Japan Society · 鲤鱼旗折纸图解', url: 'https://www.japansociety.org.uk/usercontent/4d6b93a9fba32f1b942449e601774db2/Origami-KoiNobori.pdf' },
  ],
}, diamond, [
  ['找出纸的中心', '先让左右尖角碰在一起，压出竖线并打开。再让上下尖角碰在一起，压出横线并打开。',
    crease(along(0, -1)), crease(across(0, 1))],
  ['把上下尖角折进来', '从上尖角量到下尖角，想象把这段距离分成三份。沿上方和下方的三分线各折一道，让两个尖角都朝向中间。',
    across(.5, 1), across(-.5, -1)],
  ['把鱼嘴那头折到背后', '把左尖角沿着左侧两个短边交接的位置向背面折，留下平直的一边。右尖角先留着。',
    along(-1, -1.5, { degrees: -180 })],
  ['将鱼身向下对折', '沿中间的长横线，将上半边完整地翻到下半边。让右边的尖端和下层对齐。',
    across(0, .5, { tag: upperHalf })],
  ['压出鱼头和鱼尾的斜线', '左下小角向里斜折一下，右下那段也斜着折一下。每次压出折痕后都把小角打开。',
    crease(shapeMouth(-1)), crease(taperTail(-1))],
  ['把鱼身重新展开', '沿长横线把刚才的上半边翻回去。这样上下两边都能看到用来塑形的斜折痕。',
    across(0, -.5, { degrees: -180, select: tagged(upperHalf) })],
  ['把鱼头两侧收窄', '沿着左边的两条短斜线，把上下的小角各向内收一折。中间那一小段直边留作鱼嘴。',
    shapeMouth(1), shapeMouth(-1)],
  ['折出向右收尖的鱼身', '把右边的上下两片沿长斜线收进去。再沿长横线合起鱼身，翻个面，让笔直的长边朝下。',
    taperTail(1), taperTail(-1), across(0, .5, { tag: upperHalf }), turn([1, 0, 0], 180)],
  ['压出第一道尾巴折痕', '用手指扶住长鱼身，只把最右边的尖角沿着短斜线向上折，捏出一道折痕后打开。',
    crease(foldLine(...turnTailUp))],
  ['把尾尖翻进纸层', '拨开尾尖的两层纸，从刚才的斜折痕处，把尖角推到两层中间。合上纸层时，让小尖角朝右上方。',
    pocketFold(...turnTailUp)],
  ['压出第二道尾巴折痕', '从露出的小尖角根部压一道斜线，把尖角试着向下翻，然后打开。',
    crease(foldLine(...turnTailDown, { degrees: -180 }))],
  ['做出向下垂的小尾巴', '轻轻拨开尾尖的两层纸。沿新折痕把小尖角推到中间，再压紧，让鱼尾朝下。',
    pocketFold(...turnTailDown)],
  ['画上鱼眼和鱼鳞', '在鱼嘴旁画一只眼，在鱼身上画几排小弧线。想把鲤鱼挂起来时，可以用胶带把平直的一端固定在纸吸管上。',
    addInk],
]);

function orderPaperLayers(pose) {
  return { ...pose, planarStack: true, faces: pose.faces.map((face, layer) => ({ ...face, layer })) };
}

const poses = model.poses.map(orderPaperLayers);
const decorated = poses.at(-1);
poses[poses.length - 1] = {
  ...decorated,
  transition: (amount) => orderPaperLayers(decorated.transition(amount)),
};

export const koiBanner = { ...model, poses };
