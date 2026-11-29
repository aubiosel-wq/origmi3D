import { OrigamiViewer, drawOrigamiPreview } from './fold-engine.js';
import { convertTutorial, readTutorialSource, IMPORT_EXAMPLE } from './importer.js';
import { extractTutorialSteps, mediaExtractionAvailable } from './media-extractor.js';
import { libraryModels, libraryModelById, mountCatalog, sourcesFor } from './catalog.js';

const get = (id) => document.getElementById(id);
const dom = {
  classroom: get('classroom-view'), classroomNav: get('classroom-nav'),
  library: get('library-view'), reference: get('lesson-reference'), sources: get('lesson-source-links'),
  stepReference: get('step-reference'), stepImage: get('step-reference-image'), stepCaption: get('step-reference-caption'),
  creations: get('creations-view'), creationsNav: get('creations-nav'),
  stage: get('stage'), canvas: get('fold-canvas'), stageLabel: get('stage-label'),
  title: get('lesson-title'), difficulty: get('lesson-difficulty'), detail: get('lesson-detail'),
  previous: get('previous-step'), next: get('next-step'), play: get('play-step'), replay: get('replay-step'), creases: get('toggle-creases'),
  steps: get('step-list'), stepCount: get('step-count'), progress: get('progress-fill'),
  creationGrid: get('creation-grid'), creationEmpty: get('creation-empty'),
  dialog: get('import-dialog'), form: get('import-form'), file: get('tutorial-file'),
  preview: get('source-preview'), importTitle: get('tutorial-title'), importText: get('tutorial-steps'),
  status: get('import-status'), error: get('import-error'), generate: get('generate-button'),
  toast: get('toast'), expand: get('expand-view'),
};
const STORE_KEY = 'paper-lab.creations.v1';
const modelsById = new Map();
const state = { tutorial: libraryModels[0], step: -1, player: 0, creases: false, records: loadRecords() };
const draft = { editing: null, file: null, source: null, revision: 0, extraction: null };
const thumbnailModels = new WeakMap();
let toastTimer;

const viewer = new OrigamiViewer(dom.canvas, { model: state.tutorial, stage: state.tutorial.steps.length - 1 });

function icon(name) {
  const namespace = 'http://www.w3.org/2000/svg';
  const element = document.createElementNS(namespace, 'svg');
  const path = document.createElementNS(namespace, 'use');
  element.classList.add('icon');
  element.setAttribute('aria-hidden', 'true');
  path.setAttribute('href', '#i-' + name);
  element.append(path);
  return element;
}

function element(tag, className, content) {
  const result = document.createElement(tag);
  if (className) result.className = className;
  if (content !== undefined) result.textContent = content;
  return result;
}

function button(label, iconName, classes = 'button button-secondary') {
  const control = element('button', classes);
  control.type = 'button';
  if (iconName) control.append(icon(iconName));
  if (label) control.append(label);
  return control;
}

function loadRecords() {
  try {
    const records = JSON.parse(localStorage.getItem(STORE_KEY));
    return Array.isArray(records) ? records.filter((item) =>
      typeof item.id === 'string' && typeof item.title === 'string' && typeof item.steps === 'string') : [];
  } catch {
    return [];
  }
}

function saveRecords() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state.records));
    return true;
  } catch {
    return false;
  }
}

function showToast(message) {
  clearTimeout(toastTimer);
  dom.toast.textContent = message;
  dom.toast.hidden = false;
  toastTimer = setTimeout(() => { dom.toast.hidden = true; }, 3800);
}

function syncRoute() {
  const showCreations = location.hash === '#creations';
  const routeId = /^#lesson\/([a-z0-9-]+)$/i.exec(location.hash)?.[1];
  const saved = routeId && state.records.find((record) => record.id === routeId);
  const model = libraryModelById.get(routeId) ?? (saved && getCreation(saved));
  dom.classroom.hidden = !model;
  dom.library.hidden = showCreations || Boolean(model);
  dom.creations.hidden = !showCreations;
  dom.classroomNav.classList.toggle('is-active', !showCreations);
  dom.creationsNav.classList.toggle('is-active', showCreations);
  dom.classroomNav.setAttribute('aria-current', showCreations ? 'false' : 'page');
  dom.creationsNav.setAttribute('aria-current', showCreations ? 'page' : 'false');
  if (model) {
    if (state.tutorial.id !== model.id) openTutorial(model);
    requestAnimationFrame(() => viewer.resize());
  } else if (showCreations) {
    stopPlayback();
    renderCreations();
  } else {
    stopPlayback();
    catalog.show();
  }
}

function openTutorial(tutorial, startAtFirst = false) {
  stopPlayback();
  state.tutorial = tutorial;
  state.step = startAtFirst ? 0 : -1;
  viewer.setModel(tutorial, startAtFirst ? 0 : tutorial.steps.length - 1);
  renderLesson();
}

function selectTutorial(tutorial, startAtFirst = false) {
  openTutorial(tutorial, startAtFirst);
  const route = '#lesson/' + encodeURIComponent(tutorial.id);
  if (location.hash !== route) location.hash = route;
  syncRoute();
}

function renderLesson() {
  const tutorial = state.tutorial;
  dom.title.textContent = tutorial.title;
  dom.detail.textContent = [tutorial.material, tutorial.duration && `约 ${tutorial.duration}`].filter(Boolean).join(' · ') || '由导入的步骤生成';
  dom.difficulty.textContent = tutorial.difficulty;
  dom.difficulty.dataset.level = tutorial.difficulty === '入门' ? 'beginner' : ['进阶', '挑战'].includes(tutorial.difficulty) ? 'advanced' : 'custom';
  dom.stepCount.textContent = `共 ${tutorial.steps.length} 步`;
  const list = document.createDocumentFragment();
  tutorial.steps.forEach((step, index) => {
    const item = element('li');
    const control = button('', '', 'step-button');
    const number = element('span', 'step-number', index + 1);
    const copy = element('span', 'step-copy');
    const title = element('span', 'step-title', step.title);
    const description = element('span', 'step-description', step.description);
    description.id = 'fold-step-' + index;
    control.append(number, copy);
    copy.append(title, description);
    control.setAttribute('aria-controls', description.id);
    control.addEventListener('click', () => { stopPlayback(); goToStep(index, { replay: true }); });
    item.append(control);
    list.append(item);
  });
  dom.steps.replaceChildren(list);
  dom.steps.scrollTop = 0;
  renderSources(tutorial);
  syncStepControls();
}

function renderSources(tutorial) {
  const sources = sourcesFor(tutorial);
  const items = sources.map((source) => {
    const item = element('div', 'lesson-source');
    const link = element('a', 'lesson-source-anchor');
    link.href = source.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.append(icon(source.format === '视频' ? 'video' : tutorial.openData && source.license ? 'code' : 'book'), element('span', '', source.name ?? source.source), icon('link'));
    item.append(link);
    const sourceDetails = [source.format, source.language, source.license].filter(Boolean);
    if (sourceDetails.length) item.append(element('span', 'lesson-source-meta', sourceDetails.join(' · ')));
    if (typeof source.attribution === 'string') item.append(element('p', 'lesson-source-credit', source.attribution));
    if (source.notes) item.append(element('p', 'lesson-source-credit', source.notes));
    if (source.creditUrl) {
      const credit = element('a', 'lesson-source-credit-link', '作者与项目说明');
      credit.href = source.creditUrl;
      credit.target = '_blank';
      credit.rel = 'noopener noreferrer';
      item.append(credit);
    }
    if (source.licenseUrl) {
      const license = element('a', 'lesson-source-credit-link', '授权条款');
      license.href = source.licenseUrl;
      license.target = '_blank';
      license.rel = 'noopener noreferrer';
      item.append(license);
    }
    return item;
  });
  dom.sources.replaceChildren(...items);
  dom.reference.hidden = !items.length;
}

function syncStepControls(scroll = false) {
  const { step, tutorial } = state;
  dom.stageLabel.textContent = step < 0 ? '3D 成品预览' : `第 ${step + 1} 步 · ${tutorial.steps[step].title}`;
  dom.progress.style.width = `${(step + 1) / tutorial.steps.length * 100}%`;
  dom.previous.disabled = step <= 0;
  dom.next.disabled = step === tutorial.steps.length - 1;
  dom.replay.disabled = step <= 0;
  [...dom.steps.children].forEach((item, index) => {
    const control = item.firstElementChild;
    const visible = index === step || (step < 0 && index === 0);
    if (index === step) control.setAttribute('aria-current', 'step');
    else control.removeAttribute('aria-current');
    control.classList.toggle('is-ready', step < 0 && index === 0);
    control.setAttribute('aria-expanded', String(visible));
    control.querySelector('.step-description').hidden = !visible;
    if (scroll && index === step) {
      const top = item.offsetTop;
      if (top < dom.steps.scrollTop) dom.steps.scrollTop = top;
      if (top + item.offsetHeight > dom.steps.scrollTop + dom.steps.clientHeight) {
        dom.steps.scrollTop = top + item.offsetHeight - dom.steps.clientHeight + 4;
      }
    }
  });
  dom.canvas.setAttribute('aria-label', tutorial.title + ' · ' + dom.stageLabel.textContent + '。方向键旋转，正号和负号缩放。');
  const referenceStep = tutorial.steps[step < 0 ? tutorial.steps.length - 1 : step];
  const photo = referenceStep?.image;
  dom.stepReference.hidden = !photo;
  if (photo) {
    dom.stepImage.src = photo;
    dom.stepImage.alt = referenceStep.imageAlt ?? tutorial.title + ' · ' + (step < 0 ? '完成效果' : `第 ${step + 1} 步`);
    dom.stepCaption.textContent = step < 0 ? '原始成品照片' : `原始步骤照片 · 第 ${step + 1} 步`;
  }
}

function goToStep(index, { animate = true, replay = false } = {}) {
  const clamped = Math.max(0, Math.min(index, state.tutorial.steps.length - 1));
  const adjacent = Math.abs(state.step - clamped) === 1 && state.step >= 0;
  const showFromPrevious = replay && clamped > 0;
  if (showFromPrevious) viewer.setStage(clamped - 1, { animate: false });
  state.step = clamped;
  const duration = state.tutorial.steps[clamped].animationDuration ?? 1150;
  viewer.setStage(clamped, { animate: animate && (adjacent || showFromPrevious), duration });
  syncStepControls(true);
}

function showPlayback(playing) {
  dom.play.replaceChildren(icon(playing ? 'pause' : 'play'), element('span', '', playing ? '暂停播放' : '播放演示'));
  dom.play.setAttribute('aria-pressed', String(playing));
}

function stopPlayback() {
  clearTimeout(state.player);
  state.player = 0;
  showPlayback(false);
}

function play() {
  if (state.player) {
    stopPlayback();
    return;
  }
  if (state.step < 0 || state.step === state.tutorial.steps.length - 1) goToStep(0, { animate: false });
  const advance = () => {
    const step = state.step + 1;
    if (step >= state.tutorial.steps.length) {
      stopPlayback();
      return;
    }
    goToStep(step);
    const { description, animationDuration = 1150 } = state.tutorial.steps[step];
    const hold = Math.max(animationDuration + 1700, Math.min(6200, Math.max(3000, description.length * 85)));
    state.player = setTimeout(advance, hold);
  };
  showPlayback(true);
  state.player = setTimeout(advance, 1100);
}

function tutorialCard(tutorial, onSelect) {
  const card = button('', '', 'tutorial-card');
  card.dataset.id = tutorial.id;
  card.title = tutorial.description;
  const art = element('span', 'tutorial-art');
  art.dataset.theme = tutorial.id;
  if (tutorial.poses?.length) {
    const canvas = element('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    art.append(canvas);
    thumbnailModels.set(canvas, tutorial);
  } else {
    art.append(icon('class'));
  }
  const copy = element('span', 'tutorial-copy');
  const meta = element('span', 'tutorial-meta');
  copy.append(element('strong', '', tutorial.title));
  meta.append(element('span', '', tutorial.difficulty ?? '自定义'));
  if (tutorial.steps?.length) meta.append(element('span', 'meta-separator', '·'), element('span', '', tutorial.steps.length + ' 步'));
  if (tutorial.duration) meta.append(element('span', 'meta-separator', '·'), element('span', '', tutorial.duration));
  copy.append(meta);
  card.append(art, copy);
  card.addEventListener('click', onSelect);
  return card;
}

function drawThumbnails(container) {
  for (const canvas of container.querySelectorAll('canvas')) {
    const model = thumbnailModels.get(canvas);
    if (model && canvas.clientWidth && canvas.clientHeight) drawOrigamiPreview(canvas, model);
  }
}

function getCreation(record) {
  if (!modelsById.has(record.id)) {
    try {
      const model = convertTutorial(record.steps, { title: record.title, color: record.color });
      modelsById.set(record.id, { ...model, id: record.id });
    } catch {
      modelsById.set(record.id, null);
    }
  }
  return modelsById.get(record.id);
}

function renderCreations() {
  const cards = state.records.map((record) => {
    const entry = element('article', 'creation-entry');
    const model = getCreation(record);
    const card = tutorialCard(model ?? record, () => {
      if (model) selectTutorial(model, true);
      else openImport(record);
    });
    const actions = element('div', 'creation-actions');
    const edit = button('编辑', 'edit');
    const remove = button('删除', 'trash');
    edit.setAttribute('aria-label', '编辑 ' + record.title);
    remove.setAttribute('aria-label', '删除 ' + record.title);
    edit.addEventListener('click', () => openImport(record));
    remove.addEventListener('click', () => {
      if (!confirm(`删除「${record.title}」？`)) return;
      state.records = state.records.filter((item) => item.id !== record.id);
      modelsById.delete(record.id);
      const saved = saveRecords();
      if (state.tutorial.id === record.id) {
        state.tutorial = libraryModels[0];
        state.step = -1;
        viewer.setModel(state.tutorial, state.tutorial.steps.length - 1);
        renderLesson();
      }
      renderCreations();
      showToast(saved ? '已删除创作' : '当前浏览器无法保存删除结果。');
    });
    actions.append(edit, remove);
    entry.append(card, actions);
    return entry;
  });
  dom.creationGrid.replaceChildren(...cards);
  dom.creationEmpty.hidden = cards.length > 0;
  requestAnimationFrame(() => drawThumbnails(dom.creationGrid));
}

function clearSource() {
  ++draft.revision;
  draft.extraction?.abort();
  draft.extraction = null;
  if (draft.source?.url) URL.revokeObjectURL(draft.source.url);
  draft.source = null;
  draft.file = null;
  dom.file.value = '';
  dom.preview.replaceChildren();
  dom.preview.hidden = true;
}

function status(message = '') {
  dom.status.textContent = message;
  dom.status.hidden = !message;
}

function showImportError(error) {
  const problems = error?.problems;
  dom.error.replaceChildren();
  if (problems?.length > 1) {
    const list = element('ul');
    for (const problem of problems) list.append(element('li', '', problem));
    dom.error.append(list);
  } else if (error) {
    dom.error.textContent = problems?.[0] ?? error.message ?? String(error);
  }
  dom.error.hidden = !error;
}

function openImport(record = null) {
  stopPlayback();
  clearSource();
  dom.form.reset();
  status();
  showImportError();
  dom.generate.disabled = false;
  draft.editing = record;
  dom.importTitle.value = record?.title ?? '';
  dom.importText.value = record?.steps ?? '';
  get('import-title').textContent = record ? '编辑折纸教程' : '导入折纸教程';
  dom.dialog.showModal();
}

function renderSource(source) {
  dom.preview.replaceChildren();
  dom.preview.hidden = false;
  if (source.kind !== 'text') {
    const preview = element(source.kind === 'image' ? 'img' : 'video');
    preview.src = source.url;
    if (source.kind === 'image') preview.alt = '导入的折纸教程图片';
    else {
      preview.controls = true;
      preview.playsInline = true;
      preview.preload = 'metadata';
      preview.setAttribute('aria-label', '导入的折纸教程视频');
    }
    dom.preview.append(preview);
  }
  const name = element('span', 'source-name', source.name);
  name.title = source.name;
  const actions = element('div', 'source-actions');
  if (source.kind !== 'text') {
    const extract = button('提取步骤', 'spark');
    extract.addEventListener('click', () => runExtraction(extract));
    actions.append(extract);
  }
  const remove = button('', 'close', 'icon-button');
  remove.setAttribute('aria-label', '移除文件');
  remove.addEventListener('click', () => {
    clearSource();
    status();
    dom.generate.disabled = false;
  });
  actions.append(remove);
  dom.preview.append(name, actions);
}

async function runExtraction(control) {
  if (!draft.source || !draft.file) return;
  const controller = new AbortController();
  draft.extraction?.abort();
  draft.extraction = controller;
  control.disabled = true;
  dom.generate.disabled = true;
  status('正在检查浏览器的识别能力…');
  showImportError();
  const previousText = dom.importText.value;
  try {
    const result = await extractTutorialSteps(draft.file, draft.source, {
      signal: controller.signal,
      onStatus: (message) => { if (!controller.signal.aborted) status(message); },
    });
    if (controller.signal.aborted) return;
    if (dom.importText.value !== previousText && dom.importText.value.trim()) {
      dom.importText.value += '\n' + result;
      status('提取结果已附在下方。请检查顺序，并核对标记为 REVIEW 的步骤。');
    } else {
      dom.importText.value = result;
      status('已提取步骤。请对照原教程核对，修正标记为 REVIEW 的步骤后再生成。');
    }
    dom.importText.focus();
  } catch (error) {
    if (controller.signal.aborted) return;
    status();
    if (error.name === 'Error') showImportError(error);
    else showImportError(new Error('当前设备暂时无法提取画面步骤。请对照预览填写，或导入文字和字幕。'));
  } finally {
    if (draft.extraction === controller) {
      draft.extraction = null;
      control.disabled = false;
      dom.generate.disabled = false;
    }
  }
}

async function readSource(file) {
  if (!file) return;
  clearSource();
  const revision = draft.revision;
  draft.file = file;
  dom.generate.disabled = true;
  status('正在读取文件…');
  showImportError();
  try {
    const source = await readTutorialSource(file);
    if (draft.revision !== revision) {
      if (source.url) URL.revokeObjectURL(source.url);
      return;
    }
    draft.source = source;
    renderSource(source);
    if (!dom.importTitle.value.trim()) dom.importTitle.value = source.name.replace(/\.[^.]+$/, '').slice(0, 40);
    if (source.text?.trim()) {
      dom.importText.value = source.text.slice(0, 12000);
      status(source.kind === 'image' ? '已读取图片文字。请核对后按顺序填写每个折叠动作。' : '已读取文字。你可以先核对和编辑步骤。');
    } else if (source.kind === 'text') {
      status('文件里没有读到文字，请在下方填写步骤。');
    } else {
      const available = await mediaExtractionAvailable();
      if (draft.revision !== revision) return;
      status(available ? '可以在本机提取画面步骤，也可以对照预览手动填写。' : '可对照预览填写折纸步骤，视频也可以导入 SRT 或 VTT 字幕。');
    }
  } catch (error) {
    if (draft.revision !== revision) return;
    status();
    showImportError(error);
  } finally {
    if (draft.revision === revision) dom.generate.disabled = false;
  }
}

function generate(event) {
  event.preventDefault();
  const steps = dom.importText.value.trim();
  const title = dom.importTitle.value.trim() || '我的折纸教程';
  const id = draft.editing?.id ?? 'creation-' + (globalThis.crypto?.randomUUID?.() ?? Date.now());
  try {
    const model = convertTutorial(steps, { title, color: draft.editing?.color });
    const tutorial = { ...model, id };
    const record = { id, title: tutorial.title, steps, color: tutorial.color };
    const index = state.records.findIndex((item) => item.id === id);
    if (index < 0) state.records.unshift(record);
    else state.records[index] = record;
    modelsById.set(id, tutorial);
    const persisted = saveRecords();
    dom.dialog.close();
    selectTutorial(tutorial, true);
    showToast(persisted ? '3D 演示已生成，已保存到我的创作。' : '3D 演示已生成。当前浏览器无法长期保存创作。');
  } catch (error) {
    showImportError(error);
  }
}

function syncFullscreen() {
  const expanded = Boolean(document.fullscreenElement || dom.stage.classList.contains('is-expanded'));
  dom.expand.setAttribute('aria-label', expanded ? '退出全屏' : '全屏显示');
  dom.expand.title = expanded ? '退出全屏' : '全屏显示';
}

async function toggleFullscreen() {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
  } else if (dom.stage.classList.contains('is-expanded')) {
    dom.stage.classList.remove('is-expanded');
  } else {
    try {
      if (!dom.stage.requestFullscreen) throw new Error();
      await dom.stage.requestFullscreen();
    } catch {
      dom.stage.classList.add('is-expanded');
    }
  }
  syncFullscreen();
}

const catalog = mountCatalog({ element, icon, button });
renderLesson();
syncRoute();

window.addEventListener('hashchange', () => {
  syncRoute();
  window.scrollTo({ top: 0, behavior: 'auto' });
});
window.addEventListener('resize', () => { if (!dom.creations.hidden) drawThumbnails(dom.creationGrid); });
document.addEventListener('fullscreenchange', syncFullscreen);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && dom.stage.classList.contains('is-expanded')) {
    dom.stage.classList.remove('is-expanded');
    syncFullscreen();
  }
});

get('zoom-in').addEventListener('click', () => viewer.zoomBy(1.17));
get('zoom-out').addEventListener('click', () => viewer.zoomBy(1 / 1.17));
get('reset-view').addEventListener('click', () => viewer.resetView());
dom.expand.addEventListener('click', toggleFullscreen);
dom.previous.addEventListener('click', () => { stopPlayback(); goToStep(state.step - 1); });
dom.next.addEventListener('click', () => { stopPlayback(); goToStep(state.step + 1, { replay: true }); });
dom.replay.addEventListener('click', () => { stopPlayback(); goToStep(state.step, { replay: true }); });
dom.play.addEventListener('click', play);
dom.creases.addEventListener('click', () => {
  state.creases = !state.creases;
  viewer.setCreases(state.creases);
  dom.creases.setAttribute('aria-pressed', String(state.creases));
  dom.creases.querySelector('span').textContent = state.creases ? '隐藏折痕' : '显示折痕';
});
document.querySelectorAll('.import-trigger').forEach((control) => control.addEventListener('click', () => openImport()));
get('close-import').addEventListener('click', () => dom.dialog.close());
get('cancel-import').addEventListener('click', () => dom.dialog.close());
dom.dialog.addEventListener('close', () => { clearSource(); status(); });
get('choose-tutorial-file').addEventListener('click', () => dom.file.click());
dom.file.addEventListener('change', () => readSource(dom.file.files[0]));
dom.form.addEventListener('submit', generate);
dom.importText.addEventListener('input', () => showImportError());
get('fill-example').addEventListener('click', () => {
  dom.importText.value = IMPORT_EXAMPLE;
  if (!dom.importTitle.value.trim()) dom.importTitle.value = '四角小纸包';
  showImportError();
  status();
  dom.importText.focus();
});
