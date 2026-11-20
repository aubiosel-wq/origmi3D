function mesh(points, surface, creases = []) {
  const names = Object.keys(points);
  const indices = Object.fromEntries(names.map((name, index) => [name, index]));
  return {
    vertices: names.map((name) => points[name]),
    faces: surface.map(([polygon, tone, color]) => ({
      vertices: polygon.split(' ').map((name) => indices[name]),
      tone,
      ...(color ? { color } : {}),
    })),
    creases: creases.map(([start, end]) => [indices[start], indices[end]]),
  };
}

const diamondFaces = [
  ['top left center', 1.08],
  ['top center right', 1.04],
  ['bottom center left', 0.96],
  ['bottom right center', 1.02],
];

function diamond(radius, degrees = 0, creases = []) {
  const angle = (degrees / 180) * Math.PI;
  return mesh({
    top: [0, radius, 0],
    right: [radius, 0, 0],
    bottom: [0, -radius * Math.cos(angle), radius * Math.sin(angle)],
    left: [-radius, 0, 0],
    center: [0, 0, 0],
  }, diamondFaces, creases);
}

function hingedPose(degrees, makePose) {
  return {
    ...makePose(degrees),
    transition: (amount) => makePose(degrees * amount),
  };
}

const squareBase = mesh({
  top: [0, 1.09, -0.09],
  left: [-0.85, 0.24, -0.09],
  bottom: [0, -0.61, -0.09],
  right: [0.85, 0.24, -0.09],
  topFront: [0, 1.09, -0.08],
  leftFront: [-0.74, 0.20, 0.17],
  bottomFront: [0, -0.70, 0.23],
  rightFront: [0.74, 0.20, 0.13],
  center: [0, 0.20, 0.31],
}, [
  ['top left bottom right', 0.87],
  ['topFront leftFront center', 1.12],
  ['topFront center rightFront', 1.06],
  ['leftFront bottomFront center', 1.02],
  ['center bottomFront rightFront', 0.96],
], [['topFront', 'center'], ['center', 'bottomFront']]);

const craneFaces = [
  ['bodyTop rearJoint frontJoint', 1.07],
  ['bodyTop frontFar frontJoint', 0.95],
  ['bodyTop rearJoint rearFar', 0.86],
  ['frontJoint frontSide belly bodyTop', 0.89],
  ['bodyTop belly rearSide rearJoint', 1.04],
  ['belly rearFar frontFar', 0.84],
  ['frontSide leftTip leftRidge', 1.14],
  ['leftTip leftTrailing leftRidge', 0.89],
  ['leftTrailing rearSide leftRidge', 0.96],
  ['rearSide frontSide leftRidge', 1.03],
  ['frontFar rightRidge rightTip', 1.10],
  ['rightTip rightRidge rightTrailing', 0.94],
  ['rightTrailing rightRidge rearFar', 1.00],
  ['rearFar rightRidge frontFar', 1.04],
  ['frontJoint neckTop neckSide frontSide', 1.13],
  ['frontFar neckFar neckTop frontJoint', 0.92],
  ['neckTop beak neckSide', 1.08],
  ['neckTop neckFar beak', 0.85],
  ['rearJoint rearSide tailSide tailTip', 1.02],
  ['rearFar rearJoint tailTip tailFar', 0.94],
];

const craneCreases = [
  ['leftTip', 'leftRidge'],
  ['leftRidge', 'frontSide'],
  ['rightTip', 'rightRidge'],
  ['rightRidge', 'frontFar'],
];

const openPetal = {
  bodyTop: [0, 0.33, 0.24],
  frontJoint: [0.025, 0.18, 0.02],
  rearJoint: [-0.03, 0.18, 0.02],
  frontSide: [0.43, 0.18, 0.14],
  rearSide: [-0.43, 0.18, 0.14],
  frontFar: [0.43, 0.18, -0.13],
  rearFar: [-0.43, 0.18, -0.13],
  belly: [0, -0.24, 0.23],
  leftTip: [-0.05, 1.45, 0.23],
  leftRidge: [0.02, 0.69, 0.29],
  leftTrailing: [-0.24, 0.70, 0.19],
  rightTip: [0.05, 1.45, -0.17],
  rightRidge: [-0.02, 0.69, -0.15],
  rightTrailing: [-0.21, 0.76, -0.16],
  neckTop: [0.034, -0.93, 0.04],
  neckSide: [0.145, -0.91, 0.14],
  neckFar: [0.025, -0.91, -0.055],
  beak: [0.036, -1.34, 0.075],
  tailTip: [-0.036, -1.33, 0.025],
  tailSide: [-0.21, -0.49, 0.15],
  tailFar: [-0.016, -0.46, -0.08],
};

const narrowLegs = {
  ...openPetal,
  frontJoint: [0.049, 0.17, 0.04],
  rearJoint: [-0.049, 0.17, 0.04],
  frontSide: [0.32, 0.14, 0.17],
  rearSide: [-0.32, 0.14, 0.17],
  frontFar: [0.32, 0.14, -0.14],
  rearFar: [-0.32, 0.14, -0.14],
  neckTop: [0.081, -0.93, 0.04],
  neckSide: [0.135, -0.91, 0.14],
  neckFar: [0.064, -0.91, -0.055],
  beak: [0.08, -1.34, 0.075],
  tailTip: [-0.077, -1.33, 0.025],
  tailSide: [-0.15, -0.44, 0.15],
  tailFar: [-0.048, -0.44, -0.08],
};

const raisedLegs = {
  ...narrowLegs,
  neckTop: [0.92, 0.62, 0.43],
  neckSide: [0.88, 0.58, 0.48],
  neckFar: [0.87, 0.59, 0.38],
  beak: [1.10, 0.89, 0.48],
  tailTip: [-1.21, 0.75, -0.33],
  tailSide: [-0.59, 0.27, 0.09],
  tailFar: [-0.59, 0.26, -0.10],
};

const foldedHead = {
  ...raisedLegs,
  neckTop: [0.92, 0.66, 0.43],
  neckSide: [0.87, 0.59, 0.48],
  neckFar: [0.87, 0.59, 0.38],
  beak: [1.28, 0.54, 0.49],
};

function craneSpace(points) {
  // Rotate the long axis across the camera so the near and far wings read separately.
  const across = 0.724;
  const toward = 0.690;
  return Object.fromEntries(Object.entries(points).map(([name, [length, width, height]]) => [
    name,
    [length * across - width * toward, height, length * toward + width * across],
  ]));
}

const openedWings = craneSpace({
  bodyTop: [-0.035, 0.02, 0.09],
  frontJoint: [0.36, 0, -0.09],
  rearJoint: [-0.39, 0, -0.08],
  frontSide: [0.44, 0.22, -0.16],
  rearSide: [-0.37, 0.14, -0.17],
  frontFar: [0.37, -0.15, -0.12],
  rearFar: [-0.40, -0.18, -0.12],
  belly: [-0.04, 0.04, -0.43],
  leftTip: [-0.28, 2.04, 0.40],
  leftRidge: [-0.13, 0.80, 0.22],
  leftTrailing: [-0.66, 0.82, -0.27],
  rightTip: [-0.31, -1.92, 1.04],
  rightRidge: [-0.19, -0.76, 0.29],
  rightTrailing: [-0.62, -0.72, 0.08],
  neckTop: [1.23, 0.015, 0.73],
  neckSide: [1.18, 0.10, 0.64],
  neckFar: [1.18, -0.06, 0.64],
  beak: [1.67, 0.01, 0.58],
  tailTip: [-1.55, 0.02, 0.79],
  tailSide: [-0.79, 0.13, 0.22],
  tailFar: [-0.77, -0.14, 0.22],
});

const crane = {
  id: 'crane',
  title: '千纸鹤',
  description: '从一张方纸开始，折出长长的脖子、尖尖的尾巴和舒展的翅膀。',
  material: '正方形彩纸',
  difficulty: '进阶',
  duration: '8 分钟',
  color: '#9167ed',
  view: { yaw: -0.065, pitch: 0.17, zoom: 1.06 },
  steps: [
    {
      title: '准备正方形纸',
      description: '拿一张正方形纸，把你喜欢的颜色朝下。转动纸张，让一个尖角朝向自己。',
      tip: '四个角对齐，后面的折痕才会更整齐。',
    },
    {
      title: '压出对角折痕',
      description: '把下方的尖角对准上方尖角，压平再打开。将纸转一下，换另外两个尖角再折一次。',
      tip: '打开纸后，你会看到一个大大的叉。',
    },
    {
      title: '收成小正方形',
      description: '把纸翻过来，上下、左右分别对折后打开。捏住左右两个角往中间推，再把上下两角压在一起。',
      tip: '把能够分开的几个尖角朝向自己。',
    },
    {
      title: '折出细长菱形',
      description: '将前层下方的两条边折到中线，把上方小三角折下来压出折痕。打开这三折，再向上掀起最上面一层的底角，让两侧沿折痕向内收。翻面做一次。',
      tip: '只掀起最上面那一层，下面的纸留在桌面上。',
    },
    {
      title: '收窄两条纸腿',
      description: '让能分开的两条纸腿朝下。把正面下半部分的两条外边折向中线，翻面后也这样折。',
      tip: '两条纸腿收得一样细，纸鹤的脖子和尾巴就会更对称。',
    },
    {
      title: '翻出脖子和尾巴',
      description: '一边一边来。把下面的尖端斜着往上折出折痕，再打开两层纸，把尖端沿刚才的折痕从里面翻上去。',
      tip: '两边的尖端都要从夹层里出来。',
    },
    {
      title: '折出小脑袋',
      description: '任选一个朝上的细尖角做脖子。捏住最尖的一小段，把它向下翻进两层纸中间，折成纸鹤的嘴。',
      tip: '只折尖尖的一小段，给纸鹤留一段长脖子。',
    },
    {
      title: '展开双翅',
      description: '一手捏住一边的大三角形，慢慢把翅膀往两侧展开。轻轻压一下翅膀根部，让纸鹤站得更稳。',
      tip: '轻轻拉就能张开翅膀，拉得太用力容易撕破纸。',
    },
  ],
  poses: [
    diamond(1.32),
    hingedPose(144, (degrees) => diamond(1.32, degrees, [['left', 'right'], ['center', 'top']])),
    squareBase,
    mesh(openPetal, craneFaces, [['bodyTop', 'belly'], ['frontJoint', 'neckSide'], ['rearJoint', 'tailSide']]),
    mesh(narrowLegs, craneFaces, [['bodyTop', 'belly'], ['frontJoint', 'neckSide'], ['rearJoint', 'tailSide']]),
    mesh(raisedLegs, craneFaces, [['frontJoint', 'frontSide'], ['rearJoint', 'rearSide']]),
    mesh(foldedHead, craneFaces, [['neckTop', 'neckSide'], ['neckTop', 'neckFar']]),
    mesh(openedWings, craneFaces, craneCreases),
  ],
};

const boatSheetFaces = [
  ['upperLeft upperRight middleRight middleLeft', 1.07],
  ['middleLeft middleRight lowerRight lowerLeft', 0.96],
];

function boatSheet(degrees, creases = []) {
  const angle = (degrees / 180) * Math.PI;
  const height = 1.11;
  return mesh({
    upperLeft: [-0.80, height, 0],
    upperRight: [0.80, height, 0],
    middleLeft: [-0.80, 0, 0],
    middleRight: [0.80, 0, 0],
    lowerLeft: [-0.80, -height * Math.cos(angle), height * Math.sin(angle)],
    lowerRight: [0.80, -height * Math.cos(angle), height * Math.sin(angle)],
  }, boatSheetFaces, creases);
}

const boatHat = {
  tip: [0, 1.02, 0.03],
  left: [-0.86, 0.04, 0],
  right: [0.86, 0.04, 0],
  middle: [0, -0.08, 0.15],
  leftLining: [-0.86, -0.43, -0.10],
  rightLining: [0.86, -0.43, -0.10],
  leftRim: [-0.86, -0.43, 0.16],
  rightRim: [0.86, -0.43, 0.16],
};

const boatHatFaces = [
  ['tip left leftLining rightLining right', 0.82],
  ['tip middle left', 1.12],
  ['tip right middle', 1.04],
  ['left middle right rightRim leftRim', 0.94],
];

const foldedBoatHat = {
  ...boatHat,
  leftLining: [-0.62, 0.37, -0.18],
  rightLining: [0.62, 0.37, -0.18],
  leftRim: [-0.63, 0.39, 0.23],
  rightRim: [0.63, 0.39, 0.23],
};

const boatDiamond = mesh({
  top: [0, 1.05, 0],
  left: [-0.78, 0.18, 0.05],
  right: [0.78, 0.18, 0.05],
  bottom: [0, -0.72, 0],
  front: [0, 0.18, 0.25],
  back: [0, 0.18, -0.18],
}, [
  ['top left back right', 0.88],
  ['left bottom right back', 0.91],
  ['top front left', 1.10],
  ['top right front', 1.04],
  ['left front bottom', 1.01],
  ['front right bottom', 0.93],
], [['left', 'right'], ['front', 'bottom']]);

const boatTriangle = mesh({
  top: [0, 1.0, 0],
  left: [-0.92, -0.33, 0.07],
  right: [0.92, -0.33, 0.07],
  frontTip: [0, 0.82, 0.23],
  backTip: [0, 0.80, -0.22],
  front: [0, -0.33, 0.18],
  back: [0, -0.33, -0.16],
}, [
  ['top left right', 0.97],
  ['backTip left back right', 0.91],
  ['left frontTip front', 1.12],
  ['frontTip right front', 1.04],
], [['left', 'front'], ['front', 'right']]);

const openedBoat = mesh({
  left: [-1.54, 0.24, 0],
  right: [1.54, 0.24, 0],
  centerTop: [0, 0.81, -0.05],
  leftDeck: [-0.71, 0.11, -0.34],
  centerDeck: [0, 0.06, -0.47],
  rightDeck: [0.71, 0.11, -0.34],
  leftRim: [-0.69, 0.02, 0.42],
  centerRim: [0, 0.02, 0.53],
  rightRim: [0.69, 0.02, 0.42],
  leftFloor: [-0.72, -0.46, 0.13],
  rightFloor: [0.72, -0.46, 0.13],
  centerFloor: [0, -0.49, 0.21],
  mastFoot: [0, -0.31, 0.07],
}, [
  ['left leftDeck centerDeck mastFoot', 0.81],
  ['centerDeck rightDeck right mastFoot', 0.91],
  ['centerTop leftFloor mastFoot', 1.15],
  ['centerTop mastFoot rightFloor', 1.02],
  ['centerTop rightFloor leftFloor', 0.86],
  ['left mastFoot centerRim leftRim', 0.90],
  ['right rightRim centerRim mastFoot', 0.87],
  ['left leftRim leftFloor', 1.12],
  ['leftRim centerRim centerFloor leftFloor', 1.06],
  ['centerRim rightRim rightFloor centerFloor', 0.98],
  ['rightRim right rightFloor', 1.14],
], [['leftRim', 'centerRim'], ['centerRim', 'rightRim']]);

const boat = {
  id: 'boat',
  title: '小纸船',
  description: '把一张长方形纸折成小船，带它去想象中的大海。',
  material: '长方形纸',
  difficulty: '入门',
  duration: '5 分钟',
  color: '#45c3b8',
  view: { yaw: -0.16, pitch: 0.22, zoom: 1.05 },
  steps: [
    { title: '准备长方形纸', description: '拿一张长方形纸竖着摆，两个短边分别朝上和朝下。', tip: '一张普通的打印纸就可以。' },
    { title: '把纸对折', description: '把下面的短边向上折，和上面的短边重合。压平后把纸转过来，让折过的一边朝上。', tip: '轻轻对折一下找出中点，然后打开这一折。' },
    { title: '折出屋顶', description: '把左上角和右上角斜着向下折，让折边在中线相遇。下面留出一条长边。', tip: '左右两个三角形要一样大。' },
    { title: '翻起底部纸边', description: '把下面露出的前层纸边向上折。翻面后把另一层纸边也向上折，并把露出的小角包进去。', tip: '这一步完成后，很像一顶小帽子。' },
    { title: '把小帽子收成菱形', description: '从帽子底部撑开两层，把左右两个尖角拉到一起，再把纸压扁。', tip: '把可以分开的尖角转到下面。' },
    { title: '折出小三角', description: '把最上面一层的下角向上折到顶角。翻面，把另一层下角也同样折上去。', tip: '两个尖角都要对准上方的尖角。' },
    { title: '拉开小纸船', description: '把小三角从底部撑开，再压成菱形。捏住上方左右两边的尖角向两边拉，船就展开了。', tip: '用指尖轻轻撑开底部，小船就能立在桌上。' },
  ],
  poses: [
    boatSheet(0),
    hingedPose(160, (degrees) => boatSheet(degrees, [['middleLeft', 'middleRight']])),
    mesh(boatHat, boatHatFaces, [['tip', 'middle']]),
    mesh(foldedBoatHat, boatHatFaces, [['left', 'right']]),
    boatDiamond,
    boatTriangle,
    openedBoat,
  ],
};

const foxShape = {
  leftEnd: [-1.38, 0.43, 0.03],
  rightEnd: [1.38, 0.43, 0.03],
  leftRoot: [-1.04, 0.43, 0.04],
  rightRoot: [1.04, 0.43, 0.04],
  leftJaw: [-0.55, -0.46, 0.08],
  rightJaw: [0.55, -0.46, 0.08],
  brow: [0, 0.43, 0.05],
  center: [0, -0.18, 0.19],
  chin: [0, -1.05, 0.09],
  back: [0, -0.20, -0.025],
};

const foxFaces = [
  ['leftRoot leftJaw center brow', 1.13],
  ['brow center rightJaw rightRoot', 1.04],
  ['leftJaw chin center', 1.06],
  ['center chin rightJaw', 0.97],
  ['leftRoot leftEnd leftJaw', 0.88],
  ['rightRoot rightJaw rightEnd', 0.95],
  ['leftRoot brow rightRoot back', 0.91],
  ['leftRoot back chin leftJaw', 0.93],
  ['rightRoot rightJaw chin back', 0.88],
];

const foxFolded = {
  ...foxShape,
  leftEnd: [-0.77, 0.86, 0.22],
  rightEnd: [0.77, 0.86, 0.22],
};

function foxMarkings(points) {
  const withMarkings = {
    ...points,
    leftEyeA: [-0.44, -0.10, 0.133],
    leftEyeB: [-0.40, -0.047, 0.154],
    leftEyeC: [-0.33, -0.047, 0.173],
    leftEyeD: [-0.30, -0.096, 0.179],
    leftEyeE: [-0.34, -0.145, 0.171],
    leftEyeF: [-0.40, -0.144, 0.152],
    rightEyeA: [0.44, -0.10, 0.133],
    rightEyeB: [0.40, -0.047, 0.154],
    rightEyeC: [0.33, -0.047, 0.173],
    rightEyeD: [0.30, -0.096, 0.179],
    rightEyeE: [0.34, -0.145, 0.171],
    rightEyeF: [0.40, -0.144, 0.152],
    noseLeft: [-0.115, -0.838, 0.132],
    noseRight: [0.115, -0.838, 0.132],
    noseTip: [0, -1.025, 0.119],
    leftCheekTop: [-0.49, -0.48, 0.109],
    rightCheekTop: [0.49, -0.48, 0.109],
    cheekCenter: [0, -0.66, 0.167],
    cheekPoint: [0, -1.022, 0.106],
  };
  return mesh(withMarkings, [
    ...foxFaces,
    ['leftCheekTop cheekCenter cheekPoint', 1.01, '#fff0d8'],
    ['cheekCenter rightCheekTop cheekPoint', 1.01, '#fff0d8'],
    ['leftEyeA leftEyeB leftEyeC leftEyeD leftEyeE leftEyeF', 1.0, '#382848'],
    ['rightEyeA rightEyeB rightEyeC rightEyeD rightEyeE rightEyeF', 1.0, '#382848'],
    ['noseLeft noseRight noseTip', 1.0, '#382848'],
  ], [['leftRoot', 'leftJaw'], ['rightRoot', 'rightJaw']]);
}

const fox = {
  id: 'fox',
  title: '小狐狸',
  description: '折出两只尖尖的耳朵，再给小狐狸画上眼睛和鼻子。',
  material: '正方形彩纸',
  difficulty: '入门',
  duration: '4 分钟',
  color: '#f49950',
  view: { yaw: 0.035, pitch: 0.03, zoom: 0.97 },
  steps: [
    { title: '准备正方形纸', description: '拿一张正方形纸，把想要的颜色朝下，转到一个尖角朝向自己。', tip: '橘色、红色或棕色纸都适合小狐狸。' },
    { title: '对折成三角形', description: '沿对角线对折，让一对尖角重合。把三角形转到长边朝上，尖角朝下。', tip: '下方的尖角会变成小狐狸的鼻尖。' },
    { title: '找出正中间', description: '捏住左右尖角，把它们轻轻碰在一起，在上边中点捏一下，再摊回三角形。', tip: '只需要一个小小的定位记号。' },
    { title: '折出两只耳朵', description: '把左尖角斜着向上折，让尖角高过三角形的上边。右尖角也同样折，左右稍微分开。', tip: '两只耳朵的尖尖可以向外张一点。' },
    { title: '画上眼睛和鼻子', description: '把纸翻到平整的一面，在左右各画一只眼睛，再在最下方的尖角画一个小鼻子。', tip: '给你的小狐狸加上一对小胡须也很好看。' },
  ],
  poses: [
    diamond(1.20),
    mesh(foxShape, foxFaces),
    mesh(foxShape, foxFaces, [['brow', 'center'], ['center', 'chin']]),
    mesh(foxFolded, foxFaces, [['leftRoot', 'leftJaw'], ['rightRoot', 'rightJaw']]),
    foxMarkings(foxFolded),
  ],
};

export const tutorials = [crane, boat, fox];

export function getTutorial(id) {
  return tutorials.find((tutorial) => tutorial.id === id);
}
