import { crease, diamond, foldLine, lesson, panel, pointTo, square, tagged, turn } from './library-lessons.js';

const pleatCount = 7;
const pleatWidth = .29;
const pleatLines = Array.from({ length: pleatCount }, (_, index) => -1.1 + (index + 1) * pleatWidth);
const leafBottomLeft = [-1.1, -1.1, 0];
const leafTopRight = [1.1, 1.1, 0];
const leafBottomRight = [1.1, -1.1, 0];
const leafSpineBase = [-.72, -1.1, 0];
const leafStem = foldLine(leafSpineBase, leafTopRight, leafBottomLeft);

function trimAtHeight(vertices, height, above) {
  const clipped = [];
  vertices.forEach((point, index) => {
    const next = vertices[(index + 1) % vertices.length];
    const distance = point[1] - height;
    const nextDistance = next[1] - height;
    if (above ? distance >= 0 : distance <= 0) clipped.push(point);
    if (distance * nextDistance < 0) {
      const progress = distance / (distance - nextDistance);
      clipped.push([point[0] + progress * (next[0] - point[0]), height, point[2] + progress * (next[2] - point[2])]);
    }
  });
  return clipped;
}

function accordion(papers, count, amount) {
  const bands = [];
  let startHeight = Math.min(...papers.flatMap((paper) => paper.vertices.map((point) => point[1])));
  let y = startHeight;
  let z = 0;
  let angle = 0;

  for (let index = 0; index <= pleatLines.length; index += 1) {
    const endHeight = pleatLines[index] ?? Infinity;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    for (const paper of papers) {
      const points = trimAtHeight(trimAtHeight(paper.vertices, startHeight, true), endHeight, false);
      if (points.length < 3) continue;
      bands.push({
        ...paper,
        tone: index % 2 ? .91 : 1,
        vertices: points.map(([x, height, depth]) => {
          const distance = height - startHeight;
          return [x, y + distance * cosine - depth * sine, z + distance * sine + depth * cosine];
        }),
      });
    }
    if (index === pleatLines.length) break;

    const span = endHeight - startHeight;
    y += span * cosine;
    z += span * sine;
    startHeight = endHeight;
    angle += (index % 2 ? -1 : 1) * Math.PI * Math.min(Math.max(count - index, 0), 1) * amount;
  }
  return bands;
}

function pleatMovements() {
  let flattenedPaper;
  const folds = pleatLines.map((_, index) => (paper) => {
    flattenedPaper ??= paper;
    return (progress) => accordion(flattenedPaper, index + progress, 1);
  });
  const reopen = () => (progress) => accordion(flattenedPaper, pleatCount, 1 - progress);
  return { folds, reopen };
}

const pleats = pleatMovements();
const leaf = lesson({
  id: 'pleated-leaf',
  title: '褶纹树叶',
  category: '植物',
  duration: '6 分钟',
  material: '正方形彩纸',
  color: '#5fa85d',
  backside: '#a5c77a',
  view: { yaw: -.08, pitch: .23, zoom: 1.05 },
  description: '像折小扇子一样来回折，最后把叶片张开。',
  setup: '准备一张绿色正方形彩纸，绿色一面朝上，纸边与桌边平行。',
  source: { name: 'Origami.me', url: 'https://origami.me/leaf/' },
}, square, [
  ['对角折出三角形', '把左上角折到右下角。压住从左下到右上的长折痕。', pointTo([-1.1, 1.1, 0], leafBottomRight, { tag: 'leaf-front' })],
  ['压出细细的叶柄', '贴着长斜边，从左下角折进一条窄边。左端伸出来的小尖就是叶柄。', leafStem],
  ['向下折第一道褶', '在底边上方留出一指宽。捏住右上角，沿水平线把大三角向下翻。', pleats.folds[0]],
  ['向上折第二道褶', '把长尖角翻回来，让它绕着纸条下边向上折。用手指压平窄纸条。', pleats.folds[1]],
  ['向下折第三道褶', '让右边的直边对齐，把大三角沿纸条上边向下翻。', pleats.folds[2]],
  ['向上折第四道褶', '只拿住长尖角，沿纸条下边向上翻。继续保持每道褶差不多宽。', pleats.folds[3]],
  ['向下折第五道褶', '把剩下的一段沿纸条上边折下来，压紧这一道折痕。', pleats.folds[4]],
  ['向上折第六道褶', '沿下面的纸边再翻上去。只剩一小截尖角了。', pleats.folds[5]],
  ['压下最后的尖角', '把小尖角往下折，让整张纸合成像扇子一样的一条。', pleats.folds[6]],
  ['展开扇形折痕', '轻轻拉开刚折的褶皱，让纸恢复成大三角形。保留每条折痕和叶柄。', pleats.reopen],
  ['折进正面的右下角', '捏起右下角的最上层纸，沿一条斜线向叶子里折。只折这一层。', foldLine([.51, -1.1, 0], [1.1, -.51, 0], leafBottomRight, { select: tagged('leaf-front') })],
  ['把另一层也折进来', '抬起纸看一看背面，把对应的小角向里折。两边的斜边宽度尽量相同。', foldLine([.51, -1.1, 0], [1.1, -.51, 0], leafBottomRight, { degrees: -180, select: tagged('base') })],
  ['张开叶片', '扶住叶柄，从窄边的长折痕处把上层叶片掀开，让它成为叶脉。', foldLine(leafSpineBase, leafTopRight, leafBottomRight, { degrees: 162, select: tagged('leaf-front') })],
]);

const rabbitTip = [0, 1.5, 0];
const rabbitBottom = [0, -1.5, 0];
const rabbitLeft = [-1.5, 0, 0];
const rabbitRight = [1.5, 0, 0];
const earBase = .24;
const inkColor = '#493644';

function oval(x, y, width, height, z) {
  return panel(Array.from({ length: 10 }, (_, index) => {
    const angle = 2 * Math.PI * index / 10;
    return [x + width * Math.cos(angle), y + height * Math.sin(angle), z];
  }), { color: inkColor, backColor: inkColor });
}

function inkStroke(start, end, thickness) {
  const [x1, y1] = start;
  const [x2, y2] = end;
  const norm = thickness / Math.hypot(x2 - x1, y2 - y1);
  const dx = -(y2 - y1) * norm;
  const dy = (x2 - x1) * norm;
  return panel([
    [x1 - dx, y1 - dy, .004], [x2 - dx, y2 - dy, .004],
    [x2 + dx, y2 + dy, .004], [x1 + dx, y1 + dy, .004],
  ], { color: inkColor, backColor: inkColor });
}

function addFace(papers) {
  const features = [
    oval(-.24, .84, .05, .074, .004),
    oval(.24, .84, .05, .074, .004),
    oval(0, .68, .048, .028, .004),
    inkStroke([0, .675], [0, .62], .008),
    inkStroke([0, .622], [-.064, .603], .008),
    inkStroke([-.064, .603], [-.099, .63], .008),
    inkStroke([0, .622], [.064, .603], .008),
    inkStroke([.064, .603], [.099, .63], .008),
  ];
  return (progress) => [...papers, ...features.slice(0, Math.floor(progress * features.length))];
}

const facePaper = (paper) => paper.tag !== 'ear';
const rabbit = lesson({
  id: 'moon-rabbit',
  title: '赏月小兔',
  category: '动物',
  duration: '5 分钟',
  color: '#fff1d2',
  backside: '#ffa76f',
  view: { yaw: .045, pitch: .13, zoom: 1.08 },
  description: '先折长耳朵，再把额头和下巴收平，最后给小兔画表情。',
  setup: '准备一张双色正方形纸和一支笔。浅色的一面朝上，让一个尖角指向自己。',
  source: {
    name: 'The Japan Society',
    url: 'https://www.japansociety.org.uk/usercontent/c0a66765553bcebd119b1ae068a14402/Origami-Rabbit-Instructions.pdf',
  },
}, diamond, [
  ['把方纸折成三角形', '把靠近你的下尖角折到上尖角。两角重合后，沿下方的长边压平。', pointTo(rabbitBottom, rabbitTip)],
  ['压出中间的细线', '把右角折到左角，轻压中线，再打开。它还是一个朝上的大三角形。', crease(pointTo(rabbitRight, rabbitLeft))],
  ['把底边向上翻', '沿下方的长直边往上折一指宽，保持纸条左右一样高。', foldLine([-1, earBase, 0], [1, earBase, 0], [0, 0, 0])],
  ['折起左耳', '从纸条下边的中点出发向左上斜折，把左边的细长尖角抬起来。让一边的折痕贴着中线。', foldLine([0, earBase, 0], [-1, 1 + earBase, 0], [-1.5, .48, 0], { tag: 'ear' })],
  ['折起右耳', '把右边的长尖角也向上折。右耳贴住中线，两只耳尖尽量一样高。', foldLine([0, earBase, 0], [1, 1 + earBase, 0], [1.5, .48, 0], { tag: 'ear' })],
  ['把小兔翻过来', '把整张纸左右翻过来，两只耳尖仍然朝上。', turn([0, 1, 0], 180)],
  ['收好额头尖', '捏住两耳之间的脸部尖角，向背后折一小段。耳朵留在原处。', foldLine([-1, 1.18, 0], [1, 1.18, 0], rabbitTip, { degrees: -180, select: facePaper })],
  ['把尖下巴折进去', '将最下面的小尖角向后折一点，留下平平的下巴。', foldLine([-1, .41, 0], [1, .41, 0], [0, earBase, 0], { degrees: -180 })],
  ['画出小兔的表情', '在耳朵下方画两只眼睛，再在下方添上鼻子和弯嘴。', addFace],
]);

function stackRabbitFace(pose) {
  return { ...pose, planarStack: true, faces: pose.faces.map((face, layer) => ({ ...face, layer })) };
}

// The finished paper is flat, so the drawn face should follow paper layer order.
const rabbitLast = rabbit.poses.at(-1);
rabbit.poses[rabbit.poses.length - 1] = {
  ...stackRabbitFace(rabbitLast),
  transition: (progress) => stackRabbitFace(rabbitLast.transition(progress)),
};

export const beginnerNature = [leaf, rabbit];
