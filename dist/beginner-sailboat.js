import { crease, foldLine, lesson, pointTo, square, tagged } from './library-lessons.js';

const hullLine = [[-.46, -.46, 0], [1.1, -.66, 0]];
const lowerEdge = [0, -1.1, 0];

export const simpleSailboat = lesson({
  id: 'three-fold-sailboat', title: '三折小帆船', category: '交通', duration: '4 分钟',
  color: '#43a4ac', backside: '#fff3d9', material: '正方形双色纸',
  description: '先折一面高帆，再把两层纸边分开折成船身。',
  setup: '拿一张一面有颜色、一面较浅的正方形纸，颜色朝上，四边摆正。',
  view: { yaw: -.16, pitch: .22, zoom: 1.08 },
}, square, [
  ['沿对角线折出帆', '把左上角折到右下角。把斜边压平，右边留下直直的高帆。',
    pointTo([-1.1, 1.1, 0], [1.1, -1.1, 0], { tag: 'front' })],
  ['压出斜斜的船身线', '捏住两层下边一起向上翻，折痕左高右低。压一下，再把下边放回去。',
    crease(foldLine(...hullLine, lowerEdge))],
  ['把两层纸折成船身', '沿刚压的斜线，将前层下边向上折。再把后层下边向背后折起。两片船身可以稍微张开。',
    foldLine(...hullLine, lowerEdge, { select: tagged('front'), degrees: 165 }),
    foldLine(...hullLine, lowerEdge, { select: tagged('base'), degrees: -165 })],
]);
