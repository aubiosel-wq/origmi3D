import { crease, diamond, foldLine, lesson, panel, pointTo, tagged } from './library-lessons.js';

const [left, bottom, right, top] = diamond;
const radius = right[0];
const chin = -.75 * radius;
const dark = '#282630';
const white = '#f5f3ee';

function narrowSide(side, fraction, degrees) {
  const x = side * fraction * radius;
  return foldLine([x, -radius, 0], [x, radius, 0], [side * radius, 0, 0], { degrees });
}

function finishChin(rear) {
  return foldLine([-1, chin, 0], [1, chin, 0], bottom, {
    degrees: rear ? -180 : 180,
    select: (paper) => tagged('rear')(paper) === rear,
  });
}

function patch(x, y, width, height, slant, color, progress) {
  const vertices = [[x, y, .002]];
  const segments = 24;
  for (let index = 0; index <= segments; index += 1) {
    const angle = 2 * Math.PI * index * progress / segments;
    const u = width * Math.cos(angle), v = height * Math.sin(angle);
    vertices.push([x + u * Math.cos(slant) - v * Math.sin(slant), y + u * Math.sin(slant) + v * Math.cos(slant), .002]);
  }
  return panel(vertices, { color, backColor: color });
}

const drawEyePatches = (papers) => (progress) => {
  if (progress === 0) return papers;
  const eyes = [-1, 1].map((side) => patch(side * .345, -.42, .135, .18, side * -.48, dark, progress));
  const visibleEyes = progress > .76
    ? [-1, 1].map((side) => patch(side * .319, -.397, .046, .046, 0, white, (progress - .76) / .24))
    : [];
  return [...papers, ...eyes, ...visibleEyes];
};

export const pandaFace = lesson({
  id: 'panda-face', title: '黑白熊猫脸', category: '动物', difficulty: '进阶', duration: '7 分钟',
  material: '黑白双色方纸 ＋ 黑笔', color: white, backside: dark, stackLayers: true,
  description: '折出黑耳朵和三角形鼻子，最后给熊猫添上两个黑眼圈。',
  setup: '准备一张约 15 厘米见方的黑白双色纸。白面朝上，转成菱形，让一个尖角朝向自己。',
  view: { yaw: -.09, pitch: .12, zoom: 1.22, thumbnailFit: .96 },
}, diamond, [
  ['压出竖折痕', '把右尖角对准左尖角，压平再打开。', crease(pointTo(right, left))],
  ['压出横折痕', '把上尖角对准下尖角，压平再打开。两道折痕交叉的地方就是中心。', crease(pointTo(top, bottom))],
  ['折进右角', '从中心到右尖角的距离取约五分之三，在那里沿竖线把右尖角折进来。约 15 厘米见方的纸，可以在离中心约 6.4 厘米处做个小记号。',
    narrowSide(1, .60, 180)],
  ['折进左角', '在左边同样的位置沿竖线折进左尖角。两个黑色尖角中间要留空。', narrowSide(-1, .60, 180)],
  ['把上半张纸折到背面', '沿横折痕把上半张纸向后折。让白色的大三角形留在前面，两边露出黑纸。',
    pointTo(top, bottom, { degrees: -180, tag: 'rear' })],
  ['把右耳旁的纸边折到背面', '沿上方横边从中点往右量约 5.1 厘米，在这里沿竖线把右边的纸一起向后折，留下一小块黑耳朵。',
    narrowSide(1, .48, -180)],
  ['收好左边', '在左边相同的位置把纸向后折。看看两只黑耳朵是不是一样大。', narrowSide(-1, .48, -180)],
  ['只折前层鼻子', '从上方横边往下量约 8 厘米。在这里沿横线把前面一层的下尖角往上折，让黑色三角形露出来。', finishChin(false)],
  ['把后层下巴折到背面', '把剩下的尖角沿同一条横线向背面折起来。压平下巴，留住前面的三角鼻。', finishChin(true)],
  ['画上两个黑眼圈', '在鼻子上方画两个黑色椭圆，各留一点白色当眼睛。你也可以给熊猫画一个小小的笑脸。', drawEyePatches],
]);
