const DEFAULT_VIEW = { yaw: -.24, pitch: .11, zoom: 1 };
const CAMERA_DISTANCE = 8;
const DEFAULT_PAPER = '#9065ea';

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function cameraCoordinates([x, y, z], yaw, pitch) {
  const yawCosine = Math.cos(yaw);
  const yawSine = Math.sin(yaw);
  const pitchCosine = Math.cos(pitch);
  const pitchSine = Math.sin(pitch);
  const horizontal = x * yawCosine - z * yawSine;
  const depth = x * yawSine + z * yawCosine;
  return [
    horizontal,
    y * pitchCosine - depth * pitchSine,
    y * pitchSine + depth * pitchCosine,
  ];
}

function bounds(vertices) {
  const minimum = [Infinity, Infinity, Infinity];
  const maximum = [-Infinity, -Infinity, -Infinity];
  for (const vertex of vertices) {
    for (let axis = 0; axis < 3; axis += 1) {
      minimum[axis] = Math.min(minimum[axis], vertex[axis]);
      maximum[axis] = Math.max(maximum[axis], vertex[axis]);
    }
  }
  return { minimum, maximum };
}

function midpoint(minimum, maximum) {
  return minimum.map((value, axis) => (value + maximum[axis]) / 2);
}

function faceIndices(face) {
  return Array.isArray(face) ? face : face.vertices;
}

function verticesInUse(pose) {
  const indices = new Set(pose.faces.flatMap(faceIndices));
  return indices.size ? Array.from(indices, index => pose.vertices[index]).filter(Boolean) : pose.vertices;
}

function cameraTarget(pose, yaw, pitch) {
  if (pose.target) return cameraCoordinates(pose.target, yaw, pitch);
  const active = verticesInUse(pose);
  if (!active.length) return [0, 0, 0];
  const projected = active.map(vertex => cameraCoordinates(vertex, yaw, pitch));
  const { minimum, maximum } = bounds(projected);
  return midpoint(minimum, maximum);
}

function buildFrame(poses, { yaw, pitch, fit }) {
  let width = 0;
  let height = 0;
  for (const pose of poses) {
    const active = verticesInUse(pose);
    if (!active.length) continue;
    const { minimum, maximum } = bounds(active.map(vertex => cameraCoordinates(vertex, yaw, pitch)));
    width = Math.max(width, maximum[0] - minimum[0]);
    height = Math.max(height, maximum[1] - minimum[1]);
  }
  return { width: Math.max(width, .05), height: Math.max(height, .05), fit: fit ?? .74 };
}

function ease(value) {
  return -(Math.cos(Math.PI * value) - 1) / 2;
}

function mixPoint(from, to, amount) {
  return from.map((value, axis) => value + (to[axis] - value) * amount);
}

function matchingTopology(from, to) {
  if (from.vertices.length !== to.vertices.length || from.faces.length !== to.faces.length) return false;
  return from.faces.every((face, index) => {
    const fromIndices = faceIndices(face);
    const toIndices = faceIndices(to.faces[index]);
    return fromIndices.length === toIndices.length &&
      fromIndices.every((vertex, offset) => vertex === toIndices[offset]);
  });
}

function hexColor(value) {
  if (typeof value !== 'string') return null;
  if (/^#[0-9a-f]{6}$/i.test(value)) {
    return [1, 3, 5].map(offset => Number.parseInt(value.slice(offset, offset + 2), 16));
  }
  if (/^#[0-9a-f]{3}$/i.test(value)) {
    return [...value.slice(1)].map(digit => Number.parseInt(digit + digit, 16));
  }
  return null;
}

function shade(color, amount) {
  const adjusted = color.map(channel => (
    amount >= 1 ? channel + (255 - channel) * (amount - 1) : channel * amount
  ));
  return `rgb(${adjusted.map(channel => Math.round(clamp(channel, 0, 255))).join(',')})`;
}

function illumination(points) {
  const a = points[0];
  let normal = [0, 0, 0];
  for (let index = 1; index < points.length - 1; index += 1) {
    const b = points[index].map((value, axis) => value - a[axis]);
    const c = points[index + 1].map((value, axis) => value - a[axis]);
    normal = [
      normal[0] + b[1] * c[2] - b[2] * c[1],
      normal[1] + b[2] * c[0] - b[0] * c[2],
      normal[2] + b[0] * c[1] - b[1] * c[0],
    ];
  }
  const magnitude = Math.hypot(...normal);
  if (magnitude < .00001) return 1;
  const orientation = Math.sign(normal[2]) || 1;
  const light = (-.30 * normal[0] + .37 * normal[1] + .88 * normal[2]) * orientation / magnitude;
  return .87 + .21 * clamp(light, 0, 1);
}

function silhouetteArea(points) {
  let area = 0;
  for (let index = 0; index < points.length; index += 1) {
    const point = points[index];
    const next = points[(index + 1) % points.length];
    area += point.x * next.y - point.y * next.x;
  }
  return area / 2;
}

function pathPolygon(context, points) {
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (const point of points.slice(1)) context.lineTo(point.x, point.y);
  context.closePath();
}

function drawPaperFace(context, face, cameraPoints, screenPoints, color, backFacing) {
  const faceColor = backFacing ? face.backColor ?? face.color : face.color;
  const paper = hexColor(faceColor) ?? color;
  const brightness = (face.tone ?? 1) * illumination(cameraPoints);
  const left = Math.min(...screenPoints.map(point => point.x));
  const right = Math.max(...screenPoints.map(point => point.x));
  const top = Math.min(...screenPoints.map(point => point.y));
  const bottom = Math.max(...screenPoints.map(point => point.y));
  const paint = context.createLinearGradient(left, top, right, bottom);
  paint.addColorStop(0, shade(paper, brightness + .10));
  paint.addColorStop(.5, shade(paper, brightness + .01));
  paint.addColorStop(1, shade(paper, brightness - .08));
  pathPolygon(context, screenPoints);
  context.fillStyle = paint;
  context.fill();
  context.lineWidth = .78;
  context.strokeStyle = shade(paper, brightness - .17);
  context.stroke();
}

function drawShadow(context, points, height) {
  const left = Math.min(...points.map(point => point.x));
  const right = Math.max(...points.map(point => point.x));
  const bottom = Math.max(...points.map(point => point.y));
  const radiusX = (right - left) * .47;
  if (radiusX < 2) return;
  const radiusY = clamp(radiusX * .10, 5, 18);
  context.save();
  context.translate((left + right) / 2, Math.min(bottom + height * .070, height - radiusY));
  context.scale(radiusX, radiusY);
  const shadow = context.createRadialGradient(0, 0, .04, 0, 0, 1);
  shadow.addColorStop(0, 'rgba(76, 40, 155, .20)');
  shadow.addColorStop(.52, 'rgba(99, 54, 177, .12)');
  shadow.addColorStop(1, 'rgba(122, 72, 178, 0)');
  context.fillStyle = shadow;
  context.fillRect(-1, -1, 2, 2);
  context.restore();
}

function drawCreases(context, creases, points) {
  context.save();
  context.lineWidth = 1.3;
  context.strokeStyle = 'rgba(255, 255, 255, .82)';
  context.shadowColor = 'rgba(58, 25, 131, .55)';
  context.shadowBlur = 1.8;
  context.setLineDash([5, 4]);
  context.beginPath();
  for (const [from, to] of creases) {
    const start = points[from];
    const end = points[to];
    if (!start || !end) continue;
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
  }
  context.stroke();
  context.restore();
}

function drawPose(context, pose, options) {
  const { width, height, yaw, pitch, zoom, frame, color, showCreases, shadow } = options;
  if (!pose.vertices.length || !pose.faces.length) return;
  const center = cameraTarget(pose, yaw, pitch);
  const scale = Math.min(width / frame.width, height / frame.height) * frame.fit * zoom;
  const cameraPoints = pose.vertices.map(vertex => cameraCoordinates(vertex, yaw, pitch));
  const screenPoints = cameraPoints.map(([x, y, z]) => {
    const perspective = CAMERA_DISTANCE / Math.max(2, CAMERA_DISTANCE - (z - center[2]));
    return {
      x: width * .5 + (x - center[0]) * scale * perspective,
      y: height * .475 - (y - center[1]) * scale * perspective,
      z,
    };
  });
  const stackFacing = Math.cos(yaw) * Math.cos(pitch) >= 0 ? 1 : -1;
  const faces = pose.faces.map((face, order) => {
    const indices = faceIndices(face);
    const points = indices.map(index => screenPoints[index]);
    const depth = points.reduce((total, point) => total + point.z, 0) / points.length;
    const layer = face.layer ?? 0;
    return { face, indices, points, depth: pose.planarStack ? layer * stackFacing : depth + layer * .0005, order };
  }).sort((a, b) => a.depth - b.depth || a.order - b.order);
  if (shadow) drawShadow(context, faces.flatMap(face => face.points), height);
  for (const { face, indices, points } of faces) {
    if (points.length < 3) continue;
    const area = silhouetteArea(points);
    if (Math.abs(area) < .12) continue;
    drawPaperFace(context, face, indices.map(index => cameraPoints[index]), points, color, area > 0);
  }
  if (showCreases && pose.creases.length) drawCreases(context, pose.creases, screenPoints);
}

export class OrigamiViewer {
  constructor(canvas, { model, stage = 0, showCreases = false, interactive = true, shadow = true } = {}) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.showCreases = showCreases;
    this.shadow = shadow;
    this.pointers = new Map();
    this.handlers = {};
    this.width = 0;
    this.height = 0;
    this.pixelRatio = 1;
    this.animation = null;
    this.frameRequest = 0;
    this.reducedMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.setModel(model, stage);
    if (interactive) {
      this.bindControls();
      if (typeof ResizeObserver === 'function') {
        this.resizeObserver = new ResizeObserver(() => this.resize());
        this.resizeObserver.observe(canvas);
      } else {
        this.onResize = () => this.resize();
        window.addEventListener('resize', this.onResize);
      }
    }
  }

  setModel(model, stage = 0) {
    this.cancelAnimation();
    this.model = model ?? {};
    this.color = hexColor(this.model.color) ?? hexColor(DEFAULT_PAPER);
    this.poses = (this.model.poses ?? []).map(pose => this.completePose(pose));
    this.defaultView = { ...DEFAULT_VIEW, ...this.model.view };
    this.frame = buildFrame(this.poses, this.defaultView);
    this.stage = this.stageIndex(stage);
    this.pose = this.poses[this.stage];
    this.resetView();
  }

  completePose(pose) {
    return {
      ...pose,
      faces: pose.faces ?? this.model.faces ?? [],
      creases: pose.creases ?? this.model.creases ?? [],
    };
  }

  stageIndex(stage) {
    const index = Number(stage);
    return clamp(Number.isFinite(index) ? Math.trunc(index) : 0, 0, Math.max(0, this.poses.length - 1));
  }

  setStage(stage, { animate = true, duration = 650 } = {}) {
    const index = this.stageIndex(stage);
    if (!this.poses[index]) return;
    if (index === this.stage && (!this.animation || animate)) return;
    const previousStage = this.stage;
    const from = this.pose;
    const to = this.poses[index];
    const interrupted = Boolean(this.animation);
    this.cancelAnimation();
    this.stage = index;
    if (!animate || this.reducedMotion || !from || duration <= 0) {
      this.pose = to;
      this.render();
      return;
    }

    let transition;
    if (!interrupted && index === previousStage + 1 && typeof to.transition === 'function') {
      transition = amount => this.completePose(to.transition(amount, from, to));
    }
    if (!interrupted && index === previousStage - 1 && typeof from.transition === 'function') {
      transition = amount => this.completePose(from.transition(1 - amount, to, from));
    }
    if (!transition && matchingTopology(from, to)) {
      transition = amount => ({
        ...to,
        vertices: to.vertices.map((vertex, offset) => mixPoint(from.vertices[offset], vertex, amount)),
        faces: amount < .5 ? from.faces : to.faces,
        creases: amount < .5 ? from.creases : to.creases,
        target: from.target && to.target ? mixPoint(from.target, to.target, amount) : undefined,
      });
    }
    this.animation = { from, to, transition, duration, start: performance.now(), amount: 0 };
    this.frameRequest = requestAnimationFrame(time => this.animateFrame(time));
  }

  animateFrame(time) {
    const animation = this.animation;
    if (!animation) return;
    const progress = clamp((time - animation.start) / animation.duration, 0, 1);
    animation.amount = ease(progress);
    if (progress >= 1) {
      this.pose = animation.to;
      this.animation = null;
      this.frameRequest = 0;
    } else {
      if (animation.transition) this.pose = animation.transition(animation.amount);
      this.frameRequest = requestAnimationFrame(nextTime => this.animateFrame(nextTime));
    }
    this.render();
  }

  cancelAnimation() {
    if (this.frameRequest) cancelAnimationFrame(this.frameRequest);
    this.frameRequest = 0;
    this.animation = null;
  }

  setCreases(visible) {
    this.showCreases = Boolean(visible);
    this.render();
  }

  resetView() {
    const { yaw, pitch, zoom } = this.defaultView;
    this.yaw = yaw;
    this.pitch = pitch;
    this.zoom = zoom;
    this.resize();
  }

  rotateBy(yaw, pitch = 0) {
    this.yaw += yaw;
    this.pitch = clamp(this.pitch + pitch, -1.49, 1.49);
    this.render();
  }

  zoomBy(multiplier) {
    this.zoom = clamp(this.zoom * multiplier, .45, 2.7);
    this.render();
  }

  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    const pixelRatio = Math.min(globalThis.devicePixelRatio || 1, 3);
    this.width = width || this.width || this.canvas.width;
    this.height = height || this.height || this.canvas.height;
    this.pixelRatio = pixelRatio;
    const pixelWidth = Math.max(1, Math.round(this.width * pixelRatio));
    const pixelHeight = Math.max(1, Math.round(this.height * pixelRatio));
    if (this.canvas.width !== pixelWidth) this.canvas.width = pixelWidth;
    if (this.canvas.height !== pixelHeight) this.canvas.height = pixelHeight;
    this.render();
  }

  render() {
    const { context, width, height, pixelRatio } = this;
    if (!context) return;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineJoin = 'round';
    context.lineCap = 'round';
    if (!this.pose) return;
    const animation = this.animation;
    if (animation && !animation.transition) {
      context.save();
      context.globalAlpha = 1 - animation.amount;
      drawPose(context, animation.from, this);
      context.globalAlpha = animation.amount;
      drawPose(context, animation.to, this);
      context.restore();
      return;
    }
    drawPose(context, this.pose, this);
  }

  listen(event, handler, options) {
    this.handlers[event] = handler;
    this.canvas.addEventListener(event, handler, options);
  }

  bindControls() {
    const canvas = this.canvas;
    this.listen('pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      this.pointers.set(event.pointerId, [event.clientX, event.clientY]);
      canvas.classList.add('is-dragging');
    });
    this.listen('pointermove', event => {
      const previous = this.pointers.get(event.pointerId);
      if (!previous) return;
      const point = [event.clientX, event.clientY];
      this.pointers.set(event.pointerId, point);
      if (this.pointers.size === 1) {
        this.rotateBy((point[0] - previous[0]) * .010, (point[1] - previous[1]) * .010);
      } else if (this.pointers.size === 2) {
        const stationary = [...this.pointers.entries()].find(([id]) => id !== event.pointerId)[1];
        const before = Math.hypot(previous[0] - stationary[0], previous[1] - stationary[1]);
        const after = Math.hypot(point[0] - stationary[0], point[1] - stationary[1]);
        if (before > 0 && after > 0) this.zoomBy(after / before);
      }
    });
    const finishPointer = event => {
      this.pointers.delete(event.pointerId);
      if (!this.pointers.size) canvas.classList.remove('is-dragging');
    };
    this.listen('pointerup', finishPointer);
    this.listen('pointercancel', finishPointer);
    this.listen('lostpointercapture', finishPointer);
    this.listen('wheel', event => {
      event.preventDefault();
      const multiplier = event.deltaMode === 1 ? 15 : 1;
      this.zoomBy(Math.exp(-event.deltaY * multiplier * .0014));
    }, { passive: false });
    this.listen('keydown', event => {
      const shortcuts = {
        ArrowLeft: () => this.rotateBy(-.18),
        ArrowRight: () => this.rotateBy(.18),
        ArrowUp: () => this.rotateBy(0, -.18),
        ArrowDown: () => this.rotateBy(0, .18),
        '+': () => this.zoomBy(1.15),
        '=': () => this.zoomBy(1.15),
        '-': () => this.zoomBy(1 / 1.15),
        '0': () => this.resetView(),
      };
      const shortcut = shortcuts[event.key];
      if (!shortcut) return;
      event.preventDefault();
      shortcut();
    });
  }

  destroy() {
    this.cancelAnimation();
    this.resizeObserver?.disconnect();
    if (this.onResize) window.removeEventListener('resize', this.onResize);
    for (const [event, handler] of Object.entries(this.handlers)) {
      this.canvas.removeEventListener(event, handler);
    }
    this.canvas.classList.remove('is-dragging');
    this.pointers.clear();
  }
}

export function drawOrigamiPreview(canvas, model, stage = model.poses.length - 1) {
  const thumbnail = {
    ...model,
    view: { ...model.view, fit: model.view?.thumbnailFit ?? .80 },
    poses: [model.poses[stage] ?? model.poses[0]],
  };
  new OrigamiViewer(canvas, { model: thumbnail, interactive: false, shadow: false });
}
