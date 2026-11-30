import { crease, foldLine, lesson, panel, pointTo, tagged, turn } from './library-lessons.js';

const width = 1.28;
const height = width / 2;
const paper = [[-width, -height, 0], [width, -height, 0], [width, height, 0], [-width, height, 0]];
const longAxis = [[-width, 0, 0], [width, 0, 0]];
const armColors = ['#f0a63d', '#f8bf50', '#ffd573'];
const reverseColors = ['#f8b858', '#ffcf6e', '#ffe19b'];
const wrapColor = '#50865f';
const narrowLift = Math.PI * .438;
const openLift = Math.PI * .12;
const spreadAngle = Math.PI / 3;
const foldUp = foldLine(...longAxis, [0, -height, 0], { tag: 'front' });
const front = tagged('front');

function corner(side, rear) {
  return pointTo([side * width, -height, 0], [side * (width - height), 0, 0], {
    degrees: rear ? -180 : 180, select: (patch) => front(patch) !== rear,
  });
}

function tuckEdge(rear) {
  return foldLine([-width, -height / 2, 0], [width, -height / 2, 0], [0, -height, 0], {
    degrees: rear ? -180 : 180, select: (patch) => front(patch) !== rear,
  });
}

function placeUnit(unit, index, shiftY, shiftZ) {
  return unit.map((patch) => ({
    ...patch, unit: index, color: armColors[index], backColor: reverseColors[index],
    vertices: patch.vertices.map(([x, y, z]) => [x, y + shiftY, z + shiftZ]),
  }));
}

// The first strip demonstrates the repeatable folds. The two other folded
// strips move into view at the repeat step and stay in the scene for assembly.
function collectUnits(unit) {
  return (progress) => {
    if (progress === 0) return unit;
    return [
      ...placeUnit(unit, 0, 0, 0),
      ...placeUnit(unit, 1, .78 * progress, .009 * progress),
      ...placeUnit(unit, 2, -.78 * progress, .018 * progress),
    ];
  };
}

function stackUnits(patches) {
  return (progress) => patches.map((patch) => {
    const shift = [0, .78, -.78][patch.unit];
    const lift = patch.unit * .14 * Math.sin(Math.PI * progress);
    return { ...patch, vertices: patch.vertices.map(([x, y, z]) => [x, y - shift * progress, z + lift]) };
  });
}

function wrapRibbon(progress, radius) {
  const curl = progress * Math.PI * 1.06;
  const wrapPanels = [];
  let last = null;
  for (let index = 0; index <= 20; index += 1) {
    const angle = -1.55 + (index / 20 - .5) * 2 * curl;
    const edge = [-.027, .027].map((x) => [x, radius * Math.cos(angle), .018 + radius * Math.sin(angle)]);
    if (last) wrapPanels.push(panel([last[0], last[1], edge[1], edge[0]], { color: wrapColor, backColor: wrapColor }));
    last = edge;
  }
  const end = [0, -.17 - .25 * progress, -.73];
  wrapPanels.push(panel([last[1], last[0], [end[0] - .03, end[1], end[2]], [end[0] + .03, end[1], end[2]]], {
    color: wrapColor, backColor: wrapColor,
  }));
  return wrapPanels;
}

function tieUnits(patches) {
  return (progress) => progress === 0 ? patches : [...patches, ...wrapRibbon(progress, .35)];
}

function raiseAndSpread(patches) {
  const units = patches.filter(({ unit }) => unit !== undefined)
    .map((patch) => ({ ...patch, flatVertices: patch.vertices }));
  return (progress) => {
    if (progress === 0) return patches;
    const lift = narrowLift * Math.min(1, progress / .47);
    const spread = spreadAngle * Math.max(0, (progress - .47) / .53);
    return [...arrangePetals(units, spread, () => lift), ...wrapRibbon(1, .35 - .27 * Math.min(1, progress / .47))];
  };
}

function arrangePetals(patches, spread, liftFor) {
  return patches.map((patch) => {
    const offset = .009 * patch.unit;
    const angle = (patch.unit - 1) * spread + spread / 2;
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    const lift = liftFor(patch.unit);
    return { ...patch, vertices: patch.flatVertices.map(([x, y, z]) => {
      const liftedY = y * Math.cos(lift);
      return [x * cosine - liftedY * sine, x * sine + liftedY * cosine, Math.abs(y) * Math.sin(lift) + (z - offset) + offset];
    }) };
  });
}

function openPetalPair(index) {
  return (patches) => {
    const units = patches.filter(({ unit }) => unit !== undefined);
    return (progress) => {
      if (progress === 0) return patches;
      const liftFor = (unit) => {
        const amount = Math.min(1, Math.max(0, index - unit + progress));
        return narrowLift + (openLift - narrowLift) * amount;
      };
      return [...arrangePetals(units, spreadAngle, liftFor), ...wrapRibbon(1, .08)];
    };
  };
}

const unitStages = [
  ['长边对折', '把下长边抬到上长边，压平，再把整片纸转半圈，让合起的一边朝上、开口朝下。',
    foldUp, turn([0, 0, 1], 180)],
  ['折起前面的两个角', '只拿前面一层。把左下角折向上面的合边，让左短边贴住合边。右下角也这样折。', corner(-1, false), corner(1, false)],
  ['折起背面的两个角', '翻到背面做同样的两道斜折。画面从正面显示折起的动作，你可以转动纸模看背面。', corner(-1, true), corner(1, true)],
  ['把两条开口边分别折到合边', '先把前面那条长边向上折到合边，再折背面那一条。两端的斜角一起折过去。', tuckEdge(false), tuckEdge(true)],
  ['打开长折线，压出中点', '沿第一条长折痕把两半摊开，其他折片保持折好。再把左、右尖端对齐，压出短短的中线后打开。',
    foldLine(...longAxis, [0, -height, 0], { select: front }),
    crease(foldLine([0, -1, 0], [0, 1, 0], [1, 0, 0]))],
];

export const sixPetalFlower = lesson({
  id: 'six-petal-flower', title: '六瓣纸花', category: '植物', difficulty: '进阶', duration: '9 分钟',
  material: '3 张 2∶1 长方形彩纸 ＋ 扭扭棒', color: armColors[0], backside: reverseColors[0], stackLayers: true,
  description: '把三根纸条叠起来扎在中间，再用手指撑出六片花瓣。',
  setup: '准备三张一样大的长方形纸，长是宽的两倍，例如 15 × 7.5 厘米。先把一张横放，想留在花瓣外侧的颜色朝上。',
  view: { yaw: -.14, pitch: .24, zoom: 1.10, thumbnailFit: .94 },
}, paper, [
  ...unitStages,
  ['照样折出另外两片', '用另外两张长方形纸重复刚才的折法。检查三条折好的纸片是不是一样长，中点的折痕也在同一位置。', collectUnits],
  ['把三片叠齐', '让三条纸片朝同一个方向，长边和两端对齐，再捏住中点。', stackUnits],
  ['用扭扭棒扎住中点', '把扭扭棒弯成小钩，套住三个叠在一起的中点。把两端绕在一起，长的一端留在花下面当花茎。', tieUnits],
  ['把六个尖端分开', '捏住扎好的中点，把两端的纸片分开。向左拨开两片，向右拨开两片，给六个尖端留出差不多一样的空隙。', raiseAndSpread],
  ['撑开第一对花瓣', '找到同一条纸片的两端。把拇指放进一端的两层纸之间，从下面托住，轻轻撑开。再用同样的方法撑开对面的一端。', openPetalPair(0)],
  ['撑开第二对花瓣', '换到下一条纸片，依次把两端撑开。尽量捏着花心，别拉松扎好的扭扭棒。', openPetalPair(1)],
  ['撑开最后一对花瓣', '把最后一条纸片的两端撑开。转一转花心，轻轻调匀六片花瓣。', openPetalPair(2)],
]);
