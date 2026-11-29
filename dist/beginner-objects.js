import { crease, foldLine, lesson, panel, pointTo, tagged, turn } from './library-lessons.js';

const halfWidth = 1.1;
const halfLength = 1.55;
const envelopeEnd = halfLength - halfWidth / 2;
const envelopeThird = envelopeEnd / 3;
const openEnvelopeAngle = 155;
const lowerEnvelopeFold = -envelopeThird;

function rectangle(width, height) {
  return [[-width, -height, 0], [width, -height, 0], [width, height, 0], [-width, height, 0]];
}

function foldAcross(y, side, options) {
  return foldLine([-halfWidth, y, 0], [halfWidth, y, 0], [0, side, 0], options);
}

function tuckEnvelope(papers) {
  const isFlap = tagged('envelope-lid', 'envelope-bottom');
  const base = papers.filter((paper) => !isFlap(paper));
  const lid = papers.filter(tagged('envelope-lid'));
  const bottom = papers.filter(tagged('envelope-bottom'));
  return (t) => {
    if (t === 0) return papers;
    const angle = (openEnvelopeAngle - 180) * Math.PI / 180 * t;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const lowerFlap = bottom.map((paper) => ({
      ...paper,
      vertices: paper.vertices.map(([x, y, z]) => {
        const distance = y - lowerEnvelopeFold;
        return [x, lowerEnvelopeFold + distance * cosine - z * sine, distance * sine + z * cosine];
      }),
    }));
    // The slot flexes a little as the folded end slides underneath.
    const gap = .11 * Math.sin(Math.PI * t) + .004 * t;
    const pockets = lid.map((paper) => ({
      ...paper,
      vertices: paper.vertices.map(([x, y, z]) => {
        const distanceFromEdge = Math.max(0, 1 - Math.abs(x) / (halfWidth / 2));
        const distanceFromFold = Math.max(0, (envelopeThird - y) / (2 * envelopeThird));
        return [x, y, z + gap * distanceFromEdge * distanceFromFold];
      }),
    }));
    return [...base, ...lowerFlap, ...pockets];
  };
}

const envelope = lesson({
  id: 'hidden-message-envelope', title: '藏话的信封', category: '生活', duration: '7 分钟',
  material: '长方形纸 ＋ 笔', color: '#d9819f', backside: '#f3adba',
  description: '把一句悄悄话藏在纸里，用两片小三角把信封扣住。',
  setup: '把一张长方形纸竖着放，像一本合上的书。先在朝上的一面写下悄悄话。',
  sources: [
    { name: 'The Japan Society', url: 'https://www.youtube.com/watch?v=Z1jhIf8Kop4', format: '视频', language: '英文' },
    { name: 'The Japan Society · 折法图解', url: 'https://www.japansociety.org.uk/usercontent/fae5681d9b2042d47b16899ff7686d62/Secret-Message-Envelope-Origami-Instructions.pdf', format: '图文', language: '英文' },
  ],
  view: { yaw: -.13, pitch: .21, zoom: 1.08, fit: .79, thumbnailFit: .83 },
}, rectangle(halfWidth, halfLength), [
  ['找出竖直中线', '把右边和左边对齐，压出一道折痕，再把纸打开。',
    crease(pointTo([halfWidth, 0, 0], [-halfWidth, 0, 0]))],
  ['折上方两个角', '上面的两个角分别向下、向里折。两个角尖都要碰到中线。',
    pointTo([-halfWidth, halfLength, 0], [0, halfLength - halfWidth, 0]),
    pointTo([halfWidth, halfLength, 0], [0, halfLength - halfWidth, 0])],
  ['折下方两个角', '下面的两个角分别向上、向里折。现在纸的上下两端各有一个尖角。',
    pointTo([-halfWidth, -halfLength, 0], [0, halfWidth - halfLength, 0]),
    pointTo([halfWidth, -halfLength, 0], [0, halfWidth - halfLength, 0])],
  ['两条长边靠拢', '把两条长边向里折到中线，让它们并排相碰。',
    pointTo([-halfWidth, 0, 0], [0, 0, 0]), pointTo([halfWidth, 0, 0], [0, 0, 0])],
  ['收进上下尖角', '沿着两个三角形的底边压折，让上尖角朝下、下尖角朝上，外形就成了长方形。',
    foldAcross(envelopeEnd, halfLength), foldAcross(-envelopeEnd, -halfLength)],
  ['翻到另一面', '像翻一页书一样把纸翻过去，短边仍在上下方。', turn([0, 1, 0], 180)],
  ['把上面一截折下', '从上边往下量大概整张纸的三分之一，在那里把上面一截向下折。',
    foldAcross(envelopeThird, envelopeEnd, { tag: 'envelope-lid' })],
  ['把下面一截折上', '把下面一截向上折到和上面一截一样大。先留一点缝，等一下要把纸塞进去。',
    foldAcross(lowerEnvelopeFold, -envelopeEnd, { degrees: openEnvelopeAngle, tag: 'envelope-bottom' })],
  ['把信封扣好', '轻轻掀开上面一截的两个小三角，把下方纸边塞进下面。收到信的人轻拉藏在里面的纸边，就能拆开读。', tuckEnvelope],
]);

const pianoHalf = halfWidth / 2;
const pianoBackside = '#a9d9db';

function pianoSide(side) {
  return (papers) => {
    const creaseStart = [side * pianoHalf, -halfWidth, 0];
    const creaseEnd = [side * pianoHalf, 0, 0];
    const edge = [side * halfWidth, 0, 0];
    const front = foldLine(creaseStart, creaseEnd, edge, { tag: `piano-front-${side}` })(papers.filter(tagged('front')));
    const back = foldLine(creaseStart, creaseEnd, edge, { tag: `piano-back-${side}` })(papers.filter(tagged('base')));
    const stationary = papers.filter((paper) => !tagged('front', 'base')(paper));
    return (t) => [...stationary, ...back(t), ...front(t)];
  };
}

function openPianoPocket(side) {
  return (papers) => {
    const pocket = tagged(`piano-front-${side}`, `piano-back-${side}`);
    const stationary = papers.filter((paper) => !pocket(paper));
    const tag = `piano-open-${side}`;
    return (t) => {
      if (t === 0) return papers;
      const angle = Math.PI * t;
      const sine = Math.sin(angle);
      const cosine = Math.cos(angle);
      const hinge = side * pianoHalf;
      const roof = [hinge, 0, 0];
      const foot = [hinge, -halfWidth, 0];
      // The two loose panels swing apart. The tip stays shared by both upper triangles.
      const ratio = 1 + cosine ** 2;
      const tip = t < .5
        ? [hinge - side * pianoHalf * 2 * cosine / ratio, pianoHalf * (cosine ** 2 - 1) / ratio, 0]
        : [hinge, -pianoHalf, 0];
      const x = hinge - side * pianoHalf * cosine;
      const sides = [-1, 1].flatMap((layer) => {
        const z = layer * pianoHalf * sine;
        const knee = [x, -pianoHalf, z];
        const corner = [x, -halfWidth, z];
        const orient = (points) => (side * layer > 0 ? points : points.slice().reverse());
        return [panel(orient([roof, knee, corner, foot]), { tag }), panel(orient([roof, tip, knee]), { tag })];
      });
      return [...stationary, ...sides];
    };
  };
}

function foldPianoSide(side, open = false) {
  const hinge = side * pianoHalf;
  return foldLine([hinge, -halfWidth, 0], [hinge, 0, 0], [open ? 0 : side * halfWidth, 0, 0], {
    select: tagged(`piano-open-${side}`), degrees: open ? 90 : 180,
  });
}

function drawPianoKeys(papers) {
  const isKeyboard = tagged('piano-keyboard');
  const frame = papers.filter((paper) => !isKeyboard(paper));
  const blackKeys = new Set([0, 1, 3, 4, 5]);
  const keyCount = 8;
  const blackKeyLength = pianoHalf * .52;
  const key = (farLeft, farRight, nearLeft, nearRight, color) => {
    const outline = [
      [farLeft, 0], [farRight, 0], [farRight, blackKeyLength], [nearRight, blackKeyLength],
      [nearRight, pianoHalf], [nearLeft, pianoHalf], [nearLeft, blackKeyLength], [farLeft, blackKeyLength],
    ];
    return panel(outline.filter(([x, z], index) => {
      const previous = outline[(index + outline.length - 1) % outline.length];
      return x !== previous[0] || z !== previous[1];
    }).map(([x, z]) => [x, -pianoHalf, z]), { color: pianoBackside, backColor: color });
  };
  return (t) => {
    if (t === 0) return papers;
    // Tile the paper face so dark keys and white keys are never drawn over one another.
    const keys = [];
    let farEdge = -pianoHalf;
    let nearEdge = -pianoHalf;
    for (let index = 0; index < Math.floor(t * (keyCount - 1)); index += 1) {
      const x = -pianoHalf + (index + 1) * halfWidth / keyCount;
      const farHalf = blackKeys.has(index) ? .026 : .006;
      keys.push(key(farEdge, x - farHalf, nearEdge, x - .006, '#fff5e4'));
      keys.push(key(x - farHalf, x + farHalf, x - .006, x + .006, '#343941'));
      farEdge = x + farHalf;
      nearEdge = x + .006;
    }
    keys.push(key(farEdge, pianoHalf, nearEdge, pianoHalf, '#fff5e4'));
    return [...frame, ...keys];
  };
}

const piano = lesson({
  id: 'paper-piano', title: '桌上小钢琴', category: '生活', duration: '8 分钟',
  material: '正方形彩纸 ＋ 笔', color: '#438f9d', backside: pianoBackside,
  description: '把两个小口袋压成屋顶，再撑起琴身，画上黑白琴键。',
  setup: '拿一张正方形彩纸平放，像窗户一样四边摆正。再准备一支给琴键画线的笔。',
  source: { name: 'Kids Web Japan', url: 'https://web-japan.org/kidsweb/virtual/origami/exploring02c.html' },
  view: { yaw: -.29, pitch: .38, zoom: 1.05, fit: .79, thumbnailFit: .86 },
}, rectangle(halfWidth, halfWidth), [
  ['对折成长方形', '把上边折到下边，两角对齐。让压过的折边朝上。',
    pointTo([0, halfWidth, 0], [0, -halfWidth, 0], { tag: 'front' })],
  ['压出中线', '把长方形的右边折到左边，压一压，再展开。中间留下的竖线会帮你对齐。',
    crease(pointTo([halfWidth, -pianoHalf, 0], [-halfWidth, -pianoHalf, 0]))],
  ['左右折向中线', '把左右两边各折到中线，两边像两扇小门一样相碰。', pianoSide(1), pianoSide(-1)],
  ['撑开右侧口袋', '从右边小门的下方伸进一根手指，把两层纸分开。上端沿斜线压扁，像一半小屋顶。', openPianoPocket(1)],
  ['撑开左侧口袋', '左边也先撑开、再压扁。两边的斜折痕看起来应该一样长。', openPianoPocket(-1)],
  ['向上折起琴键板', '只拿起中间下边的前面一层，沿左右屋顶的下边向上折。留在背面的纸托住它。',
    foldAcross(-pianoHalf, -halfWidth, { select: tagged('front'), tag: 'piano-keyboard' })],
  ['把两边折向中间', '沿着原来的竖折痕，把左右两翼各向中间折。', foldPianoSide(1), foldPianoSide(-1)],
  ['撑起琴身和琴键板', '把左右支脚分别打开，让支脚和背板成直角。再把琴键板向外拉开，横在两边之间。',
    foldPianoSide(1, true), foldPianoSide(-1, true),
    foldAcross(-pianoHalf, 0, { select: tagged('piano-keyboard'), degrees: 90 })],
  ['画上琴键', '在横着的琴键板上等距画几条竖线。在线条靠里面的一端添几块短短的黑键。', drawPianoKeys],
]);

export const beginnerObjects = [envelope, piano];
