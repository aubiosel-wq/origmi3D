const PAPER_RADIUS = 1.6;
const EPSILON = 1e-6;
const MAX_STEPS = 40;
const MAX_FACES = 512;

const SIDES = {
  left: '左边',
  right: '右边',
  top: '上边',
  bottom: '下边',
  topLeft: '左上角',
  topRight: '右上角',
  bottomLeft: '左下角',
  bottomRight: '右下角',
};
const CORNERS = ['topLeft', 'topRight', 'bottomRight', 'bottomLeft'];
const OPPOSITE = {
  left: 'right',
  right: 'left',
  top: 'bottom',
  bottom: 'top',
  topLeft: 'bottomRight',
  topRight: 'bottomLeft',
  bottomLeft: 'topRight',
  bottomRight: 'topLeft',
};

export const SUPPORTED_FOLDS = [
  '右边沿竖直中线向左对折',
  '左边沿竖直中线向右对折',
  '上边沿水平中线向下对折',
  '下边沿水平中线向上对折',
  '右上角沿左上到右下对角线对折',
  '左下角沿左上到右下对角线对折',
  '左上角沿左下到右上对角线对折',
  '右下角沿左下到右上对角线对折',
  '左边折到竖直中线',
  '右边折到竖直中线',
  '上边折到水平中线',
  '下边折到水平中线',
  '四个角折到中心',
  '展开',
  '全部展开',
  '翻面',
  '顺时针旋转90度',
  '逆时针旋转90度',
];

export const IMPORT_EXAMPLE = [
  '将左边沿竖直中线向右对折。',
  '展开，留下折痕。',
  '将上边沿水平中线向下对折。',
  '展开，留下折痕。',
  '将四个角折到中心。',
].map((line, index) => `${index + 1}. ${line}`).join('\n');

export class TutorialImportError extends Error {
  constructor(problems) {
    super(problems.join('\n'));
    this.name = 'TutorialImportError';
    this.problems = problems;
  }
}

const sidePatterns = [
  ['topLeft', /左上(?:角)?|(?:upper|top)[ -]left/i],
  ['topRight', /右上(?:角)?|(?:upper|top)[ -]right/i],
  ['bottomLeft', /左下(?:角)?|(?:lower|bottom)[ -]left/i],
  ['bottomRight', /右下(?:角)?|(?:lower|bottom)[ -]right/i],
  ['left', /左(?:边|侧|缘|半边)?|\bleft\b/i],
  ['right', /右(?:边|侧|缘|半边)?|\bright\b/i],
  ['top', /上(?:边|侧|缘|端|半边)?|\b(?:top|upper)\b/i],
  ['bottom', /下(?:边|侧|缘|端|半边)?|\b(?:bottom|lower)\b/i],
];

function getSide(text) {
  const matches = sidePatterns.flatMap(([side, pattern]) => {
    const match = pattern.exec(text);
    return match ? [{ side, index: match.index }] : [];
  });
  matches.sort((first, second) => first.index - second.index);
  return matches[0]?.side;
}

function transcriptLines(text) {
  const normalized = String(text ?? '').normalize('NFKC')
    .replace(/^\uFEFF/, '')
    .replace(/<(?:\/?[a-z][^>]*|\d[^>]*)>/gi, '')
    .replace(/^[ \t]*(?:WEBVTT|NOTE|STYLE|REGION)(?:[^\n]*)$/gim, '')
    .replace(/.*-->.*(?:\r?\n|$)/g, '')
    .replace(/^\s*\d+\s*$/gm, '')
    .replace(/\[(?:\d{1,2}:){1,2}\d{2}(?:[.,]\d+)?\]/g, '')
    .replace(/\b(?:\d{1,2}:){1,2}\d{2}(?:[.,]\d+)?(?=\s|$)/g, '')
    .replace(/(^|\s)(?:第\s*[\d一二三四五六七八九十]+\s*步\s*[:：.]?|(?:\d{1,2}|[一二三四五六七八九十]+)[、.)]\s*)/gm, '\n')
    .replace(/\s*(?:然后|接着|随后|再(?=将|把|折|展开|翻面)|\band then\b|\bthen\b)\s*/gi, '\n');
  return normalized
    .split(/[\r\n。；;]+|\.(?=\s|$)/)
    .map((line) => line.replace(/^[\s*#•·\-:,，：]+|[\s.!?！？,，、]+$/g, ''))
    .filter(Boolean);
}

function parseDirection(text) {
  const prefix = text.split(/沿(?:着)?|以|\balong\b|\bacross\b|\babout\b/i)[0];
  const destination = /(?:朝(?:向)?|向|往|\btoward(?:s)?\b|\bto (?:the )?\b)\s*(左|右|上|下|left|right|up|down|top|bottom)(?![上下])/i.exec(text);
  const sourceText = prefix.replace(/(?:朝(?:向)?|向|往|\btoward(?:s)?\b|\bto (?:the )?\b).*$/i, '');
  const source = getSide(sourceText);
  if (source) return source;
  if (destination) {
    const direction = { up: 'top', down: 'bottom' }[destination[1].toLowerCase()];
    return OPPOSITE[direction ?? getSide(destination[1])];
  }
  return undefined;
}

function parseLine(text) {
  if (/^(?:review\b|待核对|需要核对)/i.test(text)) return null;
  if (/^(?:[-–—\s]*)(?:(?:准备|取|拿|使用|选择|先拿|从).*(?:正方形|方形|方纸)|(?:prepare|start with|take|use).*(?:square(?: piece of)? paper|square sheet)|(?:一张)?正方形纸)[^折]*$/i.test(text)) {
    return [];
  }

  if (/^(?:把纸|将纸|将折纸|把折纸|现在|然后|最后)?\s*(?:全部展开|完全展开|展开(?:成|回)[方正]|(?:unfold|open) (?:it )?(?:completely|fully|all))/i.test(text)) {
    return [{ type: 'unfold', all: true, title: '全部展开' }];
  }
  if (/^(?:(?:请|再|轻轻|然后|接着|最后|把纸|将纸|把它|将它|把刚才的折痕|把刚才的折叠)\s*)*(?:展开|打开纸|摊开|\bunfold\b|\bopen (?:it|the paper) back\b)/i.test(text)) {
    return [{ type: 'unfold', all: false, title: '展开并保留折痕' }];
  }
  if (/翻(?:个面|面|到背面)|将纸翻过来|把纸翻过来|\b(?:flip|turn) (?:it |the paper )?over\b/i.test(text)) {
    return [{ type: 'turn', axis: /上下|水平|horizontal/i.test(text) ? 'x' : 'y', angle: Math.PI, title: '翻到另一面' }];
  }
  if (/旋转|转动|\brotate\b/i.test(text)) {
    const degrees = /(-?\d+(?:\.\d+)?)\s*(?:°|度|degrees?)?/i.exec(text);
    const amount = degrees ? Number(degrees[1]) : 90;
    if (amount === 0 || Math.abs(amount) > 360) return null;
    const turn = /逆时针|\b(?:counter|anti)[ -]?clockwise\b/i.test(text) ? 1 : -1;
    return [{ type: 'turn', axis: 'z', angle: turn * amount * Math.PI / 180, title: '旋转纸张' }];
  }

  if (!/折|\bfold\b/i.test(text)) return null;
  if (/内反折|外反折|反折|压折|翻折成|沉折|口袋|塞入|塞进|撑开|剪|撕|粘|捏|\b(?:inside reverse|outside reverse|squash|sink|pocket|tuck|cut|tear|glue|swivel|crimp)\b/i.test(text)) return null;

  const kind = /山折|向后折|往背面折|\bmountain\b|\bfold (?:it )?backward\b/i.test(text) ? 'mountain' : 'valley';
  const matchDegrees = /(\d+(?:\.\d+)?)\s*(?:°|度|degrees?)/i.exec(text);
  const degrees = matchDegrees ? Number(matchDegrees[1]) : 180;
  if (!(degrees > 0 && degrees <= 180)) return null;

  const center = /(?<!沿)(?:折(?:叠|到|向|至|进|往)\s*(?:到|向|至|往)?\s*(?:纸张的?|纸的)?(?:竖直|垂直|纵向|水平|横向)?(?:中线|中心|中间|中央|中点)|(?:to|towards?|into)\s+(?:the\s+)?(?:vertical |horizontal )?(?:cent(?:er|re)(?:line)?|middle))/i.test(text);
  if (center && /(?:四个|四只|所有|全部)角|\b(?:all|four) (?:four )?corners\b/i.test(text)) {
    return CORNERS.map((side) => ({ type: 'fold', variant: 'cornerToCenter', source: side, kind, degrees, title: `${SIDES[side]}折到中心` }));
  }

  const direction = parseDirection(text);
  const endpointsA = /左上(?:角)?\s*(?:到|至|和|与|连到?|—|–|-|→|\/)?\s*右下|右下(?:角)?\s*(?:到|至|和|与|连到?|—|–|-|→|\/)?\s*左上|(?:top|upper)[ -]left\s*(?:to|and|–|—|→)\s*(?:bottom|lower)[ -]right/i.test(text);
  const endpointsB = /左下(?:角)?\s*(?:到|至|和|与|连到?|—|–|-|→|\/)?\s*右上|右上(?:角)?\s*(?:到|至|和|与|连到?|—|–|-|→|\/)?\s*左下|(?:bottom|lower)[ -]left\s*(?:to|and|–|—|→)\s*(?:top|upper)[ -]right|(?:top|upper)[ -]right\s*(?:to|and|–|—|→)\s*(?:bottom|lower)[ -]left/i.test(text);

  if (center && direction) {
    const variant = CORNERS.includes(direction) ? 'cornerToCenter' : 'edgeToCenter';
    return [{ type: 'fold', variant, source: direction, kind, degrees, title: `${SIDES[direction]}折到中间` }];
  }

  const diagonal = endpointsA || endpointsB || /对角|斜折|\bdiagonal(?:ly)?\b/i.test(text);
  if (diagonal) {
    const firstAxis = endpointsA || (!endpointsB && ['topRight', 'bottomLeft'].includes(direction));
    const validCorners = firstAxis ? ['topRight', 'bottomLeft'] : ['topLeft', 'bottomRight'];
    if (CORNERS.includes(direction) && !validCorners.includes(direction)) return null;
    const source = validCorners.includes(direction) ? direction : validCorners[1];
    return [{ type: 'fold', variant: 'diagonal', source, firstAxis, kind, degrees, title: `${SIDES[source]}沿对角线折叠` }];
  }

  const target = /(?:折(?:叠)?(?:到|向|至)|并到|对准|\bto(?:ward)?\b)\s*(?:the\s+)?(.*)$/i.exec(text)?.[1];
  if (target && direction) {
    const destination = getSide(target);
    if (destination && CORNERS.includes(direction) && CORNERS.includes(destination) && direction !== destination) {
      return [{ type: 'fold', variant: 'cornerToCorner', source: direction, destination, kind, degrees, title: `${SIDES[direction]}折到${SIDES[destination]}` }];
    }
    if (destination === OPPOSITE[direction] && !CORNERS.includes(direction)) {
      return [{ type: 'fold', variant: 'half', source: direction, kind, degrees, title: `${SIDES[direction]}沿中线对折` }];
    }
  }

  const vertical = /(?:竖直|竖向|垂直|纵向)(?:中线|折痕|中心线|折|对折)|竖着|\bverticall?y?\b/i.test(text);
  const horizontal = /(?:水平|横向)(?:中线|折痕|中心线|折|对折)|横着|\bhorizontal(?:ly)?\b/i.test(text);
  const half = /对折|中线|中心线|折成两半|\b(?:in half|centerline|centreline|cent(?:er|re) line|middle crease)\b/i.test(text);
  if (!(half || vertical || horizontal) || CORNERS.includes(direction)) return null;
  if (vertical && ['top', 'bottom'].includes(direction)) return null;
  if (horizontal && ['left', 'right'].includes(direction)) return null;
  const source = direction ?? (horizontal ? 'bottom' : 'right');
  if (!vertical && !horizontal && !direction && !/对折|折成两半|\bin half\b/i.test(text)) return null;
  return [{ type: 'fold', variant: 'half', source, kind, degrees, title: `${SIDES[source]}沿中线对折` }];
}

function boundsOf(faces) {
  const points = faces.flat();
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  return { minX, minY, maxX, maxY, centerX: (minX + maxX) / 2, centerY: (minY + maxY) / 2 };
}

function sidePoint(side, box) {
  const x = /left/i.test(side) ? box.minX : /right/i.test(side) ? box.maxX : box.centerX;
  const y = /top/i.test(side) ? box.maxY : /bottom/i.test(side) ? box.minY : box.centerY;
  return [x, y, 0];
}

function foldLine(action, box, reference) {
  const source = sidePoint(action.source, box);
  if (action.variant === 'diagonal') {
    const start = sidePoint(action.firstAxis ? 'topLeft' : 'bottomLeft', box);
    const end = sidePoint(action.firstAxis ? 'bottomRight' : 'topRight', box);
    return { origin: start, direction: [end[0] - start[0], end[1] - start[1], 0], source };
  }

  let target = [box.centerX, box.centerY, 0];
  if (action.variant === 'cornerToCorner') {
    target = sidePoint(action.destination, box);
  } else if (action.variant === 'cornerToCenter') {
    target = [reference.centerX, reference.centerY, 0];
  } else if (action.variant === 'edgeToCenter') {
    target = ['left', 'right'].includes(action.source)
      ? [reference.centerX, source[1], 0]
      : [source[0], reference.centerY, 0];
  }
  const movedPoint = [source[0] - target[0], source[1] - target[1], 0];
  const pivot = action.variant === 'half' ? target : [
    (source[0] + target[0]) / 2,
    (source[1] + target[1]) / 2,
    0,
  ];
  return { origin: pivot, direction: [-movedPoint[1], movedPoint[0], 0], source };
}

function unit(vector) {
  const length = Math.hypot(...vector);
  if (length < EPSILON) throw new Error('纸张在这个方向上的宽度太小。');
  return vector.map((entry) => entry / length);
}

function cleanPolygon(points) {
  return points.filter((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length];
    return Math.hypot(...point.map((value, coordinate) => value - previous[coordinate])) > EPSILON;
  });
}

function clipPolygon(points, distance, sign) {
  const clipped = [];
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];
    const start = sign * distance(point);
    const end = sign * distance(next);
    if (start >= -EPSILON) clipped.push(point);
    if ((start > EPSILON && end < -EPSILON) || (start < -EPSILON && end > EPSILON)) {
      const ratio = start / (start - end);
      clipped.push(point.map((coordinate, axis) => coordinate + (next[axis] - coordinate) * ratio));
    }
  });
  return cleanPolygon(clipped);
}

function rotatePoint(point, origin, axis, angle) {
  const vector = point.map((coordinate, index) => coordinate - origin[index]);
  const dot = vector.reduce((sum, coordinate, index) => sum + coordinate * axis[index], 0);
  const cross = [
    axis[1] * vector[2] - axis[2] * vector[1],
    axis[2] * vector[0] - axis[0] * vector[2],
    axis[0] * vector[1] - axis[1] * vector[0],
  ];
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  return vector.map((coordinate, index) => {
    const rotated = origin[index] + coordinate * cosine + cross[index] * sine + axis[index] * dot * (1 - cosine);
    return Math.abs(rotated) < EPSILON ? 0 : rotated;
  });
}

function makeFold(faces, action, reference) {
  if (faces.some((face) => face.some((vertex) => Math.abs(vertex[2]) > EPSILON))) {
    throw new Error('纸张仍有部分立起。请先展开，或将上一个折叠角度改为 180 度。');
  }
  const { origin, direction, source } = foldLine(action, boundsOf(faces), reference);
  const axis = unit(direction);
  const distance = ([x, y]) => axis[0] * (y - origin[1]) - axis[1] * (x - origin[0]);
  const movingSide = Math.sign(distance(source));
  if (!movingSide) throw new Error('无法确定折线的活动侧。');

  const moving = faces.map((face) => clipPolygon(face, distance, movingSide)).filter((face) => face.length >= 3);
  const fixed = faces.map((face) => clipPolygon(face, distance, -movingSide)).filter((face) => face.length >= 3);
  if (!(moving.length && fixed.length)) throw new Error('折线没有将当前纸张分成两侧。');
  if (fixed.length + moving.length > MAX_FACES) throw new Error('纸张层数超出此演示可处理的范围。');

  const mountain = action.kind === 'mountain';
  const angle = movingSide * action.degrees * Math.PI / 180 * (mountain ? -1 : 1);
  return (progress) => {
    const rotated = moving.map((face) => face.map((point) => rotatePoint(point, origin, axis, angle * progress)));
    return mountain ? [...rotated, ...fixed] : [...fixed, ...rotated];
  };
}

function makeTurn(faces, action) {
  const box = boundsOf(faces);
  const origin = [box.centerX, box.centerY, 0];
  const axis = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }[action.axis];
  return (polygons, progress) => {
    const turned = polygons.map((face) => face.map((point) => rotatePoint(point, origin, axis, action.angle * progress)));
    if (action.axis !== 'z' && progress > 0.5) turned.reverse();
    return turned;
  };
}

function makePose(faces, transition, backside) {
  const vertices = [];
  const indexedFaces = faces.map((face) => {
    const ids = face.map((point) => vertices.push(point) - 1);
    return { vertices: ids, backColor: backside };
  });

  // Flat folds contain coincident layers. Shared edges give the viewer a visible crease.
  const edges = new Map();
  const creases = [];
  const pointKey = (point) => point.map((value) => Math.round(value * 100000)).join(',');
  indexedFaces.forEach((face) => face.vertices.forEach((start, index) => {
    const end = face.vertices[(index + 1) % face.vertices.length];
    const key = [pointKey(vertices[start]), pointKey(vertices[end])].sort().join(' | ');
    const count = (edges.get(key) ?? 0) + 1;
    edges.set(key, count);
    if (count === 2) creases.push([start, end]);
  }));

  return { vertices, faces: indexedFaces, creases, transition };
}

function lighterPaper(color) {
  const normalized = /^#[0-9a-f]{6}$/i.test(color) ? color.slice(1) : '8f68e9';
  const channels = [0, 2, 4].map((offset) => {
    const value = parseInt(normalized.slice(offset, offset + 2), 16);
    return Math.round(value * 0.67 + 255 * 0.33).toString(16).padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

export function convertTutorial(text, { title = '我的折纸教程', color = '#8f68e9' } = {}) {
  const lines = transcriptLines(text);
  const actions = [];
  const problems = [];
  let faceDown = false;
  lines.forEach((line, index) => {
    const parsed = parseLine(line);
    if (!parsed) {
      problems.push(`第 ${index + 1} 行「${line}」无法确定折法。请写明移动的边或角，以及折叠所沿的线。`);
      return;
    }
    if (!parsed.length && /彩(?:色)?面朝下|有颜色的一面朝下|白(?:色)?面朝上|colo[u]?r(?:ed)? side down|white side up/i.test(line)) faceDown = true;
    parsed.forEach((action) => actions.push({ ...action, description: line, line: index + 1 }));
  });
  if (!problems.length && !actions.length) problems.push('请输入至少一个折叠步骤。');
  if (actions.length > MAX_STEPS) problems.push(`请把教程分为每次最多 ${MAX_STEPS} 步。`);
  if (problems.length) throw new TutorialImportError(problems);

  let faces = [[
    [-PAPER_RADIUS, -PAPER_RADIUS, 0], [PAPER_RADIUS, -PAPER_RADIUS, 0],
    [PAPER_RADIUS, PAPER_RADIUS, 0], [-PAPER_RADIUS, PAPER_RADIUS, 0],
  ]];
  if (faceDown) faces[0].reverse();
  let history = [];
  let centerReference;
  const backside = lighterPaper(color);
  const poses = [makePose(faces, undefined, backside)];
  const steps = [{ title: '准备方形纸', description: `拿出一张正方形纸，将彩色面朝${faceDown ? '下' : '上'}。` }];

  actions.forEach((action) => {
    let renderFaces;
    const toCenter = ['cornerToCenter', 'edgeToCenter'].includes(action.variant);
    centerReference = toCenter ? (centerReference ?? boundsOf(faces)) : undefined;
    try {
      if (action.type === 'fold') {
        renderFaces = makeFold(faces, action, centerReference);
        history.push(renderFaces);
      } else if (action.type === 'turn') {
        const turn = makeTurn(faces, action);
        const beforeTurn = faces;
        renderFaces = (progress) => turn(beforeTurn, progress);
        history = history.map((priorFold) => (progress) => turn(priorFold(progress), 1));
      } else if (action.type === 'unfold') {
        if (!history.length) throw new Error('目前没有可展开的折叠。');
        const folds = history.splice(action.all ? 0 : history.length - 1).reverse();
        renderFaces = (progress) => {
          const offset = progress * folds.length;
          const index = Math.min(folds.length - 1, Math.floor(offset));
          return folds[index](1 - (offset - index));
        };
      }
    } catch (error) {
      throw new TutorialImportError([`第 ${action.line} 行「${action.description}」：${error.message}`]);
    }
    faces = renderFaces(1);
    const transition = (progress) => makePose(renderFaces(progress), undefined, backside);
    poses.push(makePose(faces, transition, backside));
    steps.push({ title: action.title, description: action.description });
  });

  const view = { yaw: -0.24, pitch: 0.48, zoom: 1 };
  return {
    id: 'imported',
    title: title.trim() || '我的折纸教程',
    color,
    difficulty: '自定义',
    description: '来自你导入的折纸步骤。',
    steps,
    poses,
    view,
    model: { color, poses, view },
  };
}

async function extractImageText(file) {
  if (typeof globalThis.TextDetector !== 'function' || typeof createImageBitmap !== 'function') return '';
  let bitmap;
  let timeout;
  try {
    bitmap = await createImageBitmap(file);
    const detector = new globalThis.TextDetector();
    const lines = await Promise.race([
      detector.detect(bitmap),
      new Promise((resolve) => { timeout = setTimeout(() => resolve([]), 2500); }),
    ]);
    const positioned = lines.every((line) => line.boundingBox);
    if (positioned) {
      lines.sort((first, second) => {
        const a = first.boundingBox;
        const b = second.boundingBox;
        return Math.abs(a.y - b.y) < Math.min(a.height, b.height) / 2 ? a.x - b.x : a.y - b.y;
      });
    }
    return lines.map((line) => line.rawValue).filter(Boolean).join('\n');
  } catch {
    return '';
  } finally {
    clearTimeout(timeout);
    bitmap?.close();
  }
}

export async function readTutorialSource(file) {
  if (!file) throw new TutorialImportError(['请选择一个教程文件。']);
  const filename = file.name ?? '折纸教程';
  const extension = filename.split('.').at(-1)?.toLowerCase();
  if (file.type?.startsWith('text/') || ['txt', 'md', 'vtt', 'srt'].includes(extension)) {
    const raw = await file.text();
    return { kind: 'text', name: filename, text: ['vtt', 'srt'].includes(extension) ? transcriptLines(raw).join('\n') : raw };
  }

  let kind;
  if (file.type?.startsWith('image/') || ['png', 'jpg', 'jpeg', 'gif', 'webp', 'avif', 'bmp', 'heic'].includes(extension)) {
    kind = 'image';
  } else if (file.type?.startsWith('video/') || ['mp4', 'webm', 'mov', 'm4v', 'ogv'].includes(extension)) {
    kind = 'video';
  }
  if (!kind) throw new TutorialImportError(['请选择图片、视频、文本或 SRT / VTT 字幕文件。']);
  const url = URL.createObjectURL(file);
  const source = { kind, name: filename, url };
  if (kind === 'image') source.text = await extractImageText(file);
  return source;
}
