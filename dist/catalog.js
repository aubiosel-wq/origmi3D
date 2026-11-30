import { drawOrigamiPreview } from './fold-engine.js';
import { tutorials } from './tutorials.js';
import { libraryLessons } from './library-lessons.js';
import { beginnerObjects } from './beginner-objects.js';
import { beginnerNature } from './beginner-nature.js';
import { beginnerPlay } from './beginner-play.js';
import { koiBanner } from './beginner-koi.js';
import { simpleSailboat } from './beginner-sailboat.js';
import { jumpingFrog } from './intermediate-frog.js';
import { giftBox } from './intermediate-box.js';
import { stealthGlider } from './intermediate-glider.js';
import { pandaFace } from './intermediate-panda.js';
import { sixPetalFlower } from './intermediate-flower.js';
import { flowerStem } from './intermediate-stem.js';
import { openModels } from './open-models.js';
import { resources } from './resource-catalog.js';

const beginnerLessons = [simpleSailboat, koiBanner, ...beginnerObjects, ...beginnerNature, ...beginnerPlay];
const intermediateLessons = [pandaFace, sixPetalFlower, flowerStem, jumpingFrog, giftBox, stealthGlider];
const featuredOrder = [
  'crane', 'paper-airplane', simpleSailboat.id, koiBanner.id, ...intermediateLessons.map(({ id }) => id),
  ...beginnerLessons.slice(2).map(({ id }) => id), 'fox', 'tulip', 'boat', 'heart', 'puppy', 'paper-cup',
];
const baseCategories = { crane: '动物', boat: '交通', fox: '动物' };
const formats = ['所有形式', '3D 演示', '图文', '视频', ...(resources.some((resource) => resource.format === '折痕图') ? ['折痕图'] : []), '开源数据'];
const formatIcons = { '3D 演示': 'class', 图文: 'book', 视频: 'video', 折痕图: 'fold', 开源数据: 'code' };
const categories = ['全部主题', '动物', '植物', '交通', '生活', '节日', '玩具'];
const pageSize = 12;
const openProjects = [
  { title: 'PurelandFold', url: 'https://huggingface.co/datasets/mayaweiz/PurelandFold', license: 'CC BY 4.0', description: '收录折纸照片、折痕和逐步折叠数据。' },
  { title: 'FOLD', url: 'https://github.com/edemaine/fold', license: 'MIT', description: '用于记录折痕、纸面和折叠状态的文件格式与工具。' },
  { title: 'Origami Simulator', url: 'https://github.com/amandaghassaei/OrigamiSimulator', license: 'MIT', description: '在浏览器中探索折痕如何让纸面折叠。' },
];

export const libraryModels = [
  ...tutorials.map((model) => ({ ...model, category: baseCategories[model.id] })),
  ...libraryLessons,
  ...beginnerLessons,
  ...intermediateLessons,
  ...openModels.map((model) => ({ ...model, openData: true })),
];
export const libraryModelById = new Map(libraryModels.map((model) => [model.id, model]));

export function sourcesFor(model) {
  const listed = model.sources ?? (model.source ? [model.source] : model.reference ? [model.reference] : []);
  const originals = resources.filter((resource) => (resource.lessonId ?? resource.relatedLesson) === model.id)
    .map((resource) => ({
      name: resource.source,
      url: resource.url,
      format: resource.format,
      language: resource.language,
      license: resource.license,
      licenseUrl: resource.licenseUrl,
      attribution: resource.attribution,
      notes: resource.relatedLesson ? '同主题参考视频。' : undefined,
    }));
  return [...new Map([...listed, ...originals].map((source) => [source.url, source])).values()];
}

function normalize(value) {
  return String(value ?? '').trim().toLocaleLowerCase().normalize('NFKC');
}

function matchesQuery(entry, query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const sources = entry.model ? sourcesFor(entry.model).map((source) => source.name ?? source.source) : [entry.source, entry.language];
  const values = [entry.title, entry.category, entry.description, entry.format, entry.id, entry.difficulty, ...sources, ...(entry.aliases ?? [])];
  const haystack = values.map(normalize).join(' ');
  return terms.every((term) => haystack.includes(term));
}

function itemsForDisplay() {
  const featured = featuredOrder.map((id) => libraryModelById.get(id)).filter(Boolean);
  const openFeatured = libraryModels.find((model) => model.openData);
  const remaining = libraryModels.filter((model) => !featuredOrder.includes(model.id) && model !== openFeatured);
  const modelCard = (model) => ({ ...model, model, format: '3D 演示' });
  const firstResources = [
    resources.find((resource) => resource.format === '视频'),
    resources.find((resource) => resource.format === '图文' && !resource.lessonId),
  ].filter(Boolean);
  return [
    ...featured.slice(0, 4).map(modelCard),
    ...featured.slice(4, 6).map(modelCard),
    ...[openFeatured].filter(Boolean).map(modelCard),
    ...firstResources,
    ...featured.slice(6).map(modelCard),
    ...remaining.map(modelCard),
    ...resources.filter((resource) => !firstResources.includes(resource)),
  ];
}

export function mountCatalog({ element, icon, button }) {
  const get = (id) => document.getElementById(id);
  const entries = itemsForDisplay();
  const filter = { category: categories[0], difficulty: '', format: formats[0], query: '', limit: pageSize };
  const grid = get('catalog-grid');
  const search = get('catalog-query');
  const difficulty = get('difficulty-filter');
  const count = get('catalog-count');
  const empty = get('catalog-empty');
  const more = get('show-more');
  const projects = get('open-projects');
  const canvases = new WeakMap();
  const dimensions = new WeakMap();

  function draw(canvas) {
    const model = canvases.get(canvas);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!model || !width || !height) return;
    const size = width + 'x' + height;
    if (dimensions.get(canvas) === size) return;
    dimensions.set(canvas, size);
    drawOrigamiPreview(canvas, model);
  }

  const observed = new ResizeObserver((sizes) => sizes.forEach(({ target }) => draw(target)));
  function setupModelArt(canvas, model) {
    canvases.set(canvas, model);
    observed.observe(canvas);
  }

  for (const id of ['crane', 'boat', 'fox']) {
    const model = libraryModelById.get(id);
    const canvas = get('hero-' + id);
    setupModelArt(canvas, {
      ...model,
      view: { ...model.view, thumbnailFit: id === 'crane' ? .98 : .8 },
    });
  }

  const stats = get('library-stats');
  stats.append(
    stat(libraryModels.length, '个 3D 演示', 'class'),
    stat(resources.length, '个原站教程', 'book'),
  );

  get('open-project-grid').replaceChildren(...openProjects.map((project) => {
    const link = element('a', 'open-project');
    link.href = project.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const title = element('span', 'open-project-name');
    title.append(icon('code'), element('strong', '', project.title), icon('link'));
    link.append(title, element('span', 'open-project-license', project.license), element('p', '', project.description));
    return link;
  }));

  function stat(number, label, iconName) {
    const item = element('span', 'hero-stat');
    item.append(icon(iconName), element('strong', '', number), label);
    return item;
  }

  function buildChoices(container, choices, field) {
    for (const choice of choices) {
      const control = button(choice, '', field === 'category' ? 'category-choice' : 'format-choice');
      control.dataset.value = choice;
      control.setAttribute('aria-pressed', String(filter[field] === choice));
      control.addEventListener('click', () => {
        filter[field] = choice;
        update();
      });
      container.append(control);
    }
  }

  const categoryChoices = get('category-filter');
  const formatChoices = get('format-filter');
  buildChoices(categoryChoices, categories, 'category');
  buildChoices(formatChoices, formats, 'format');

  function entryCard(entry) {
    const article = element('article', 'catalog-card');
    const link = element('a', 'catalog-card-link');
    if (entry.model) {
      link.href = '#lesson/' + encodeURIComponent(entry.id);
    } else {
      link.href = entry.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.setAttribute('aria-label', entry.title + '，来自 ' + entry.source + '，新标签页打开');
    }
    const art = element('div', 'catalog-card-art');
    if (entry.model) {
      art.style.setProperty('--model-color', entry.color);
      const canvas = element('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      art.append(canvas);
      setupModelArt(canvas, entry.model);
    } else {
      art.dataset.format = entry.format;
      art.setAttribute('aria-hidden', 'true');
      art.append(icon(formatIcons[entry.format] ?? 'book'));
    }
    const format = element('span', 'catalog-format');
    format.append(icon(formatIcons[entry.format]), entry.format);
    art.append(format);

    const copy = element('div', 'catalog-card-copy');
    const meta = element('div', 'catalog-meta');
    const difficultyTag = element('span', 'catalog-difficulty', entry.difficulty);
    difficultyTag.dataset.difficulty = entry.difficulty;
    meta.append(difficultyTag, element('span', '', entry.category));
    if (entry.model) meta.append(element('span', '', entry.steps.length + ' 步'));
    else {
      if (entry.language) meta.append(element('span', '', entry.language));
      if (entry.license) meta.append(element('span', '', entry.license));
    }
    copy.append(element('h3', '', entry.title), meta, element('p', '', entry.description));

    const action = element('div', 'catalog-card-action');
    if (entry.model) {
      action.append(element('span', '', '开始跟折'));
      if (entry.openData) {
        const open = element('span', 'catalog-open-tag');
        open.append(icon('code'), '开源数据');
        action.append(open);
      }
    } else {
      action.append(element('span', 'catalog-provider', entry.source), icon('link'));
    }
    copy.append(action);
    link.append(art, copy);
    article.append(link);
    const related = !entry.model && libraryModelById.get(entry.lessonId ?? entry.relatedLesson);
    if (related) {
      const practice = element('a', 'related-practice');
      practice.href = '#lesson/' + encodeURIComponent(related.id);
      practice.append(icon('class'), '同主题 3D 演示');
      article.append(practice);
    }
    return article;
  }

  function matchingEntries() {
    return entries.filter((entry) => {
      if (filter.category !== categories[0] && entry.category !== filter.category) return false;
      if (filter.difficulty && entry.difficulty !== filter.difficulty) return false;
      if (filter.format === '开源数据' ? !entry.openData : filter.format !== formats[0] && entry.format !== filter.format) return false;
      return matchesQuery(entry, filter.query);
    });
  }

  function update(resetLimit = true) {
    if (resetLimit) filter.limit = pageSize;
    for (const [container, field] of [[categoryChoices, 'category'], [formatChoices, 'format']]) {
      for (const control of container.children) {
        control.setAttribute('aria-pressed', String(control.dataset.value === filter[field]));
      }
    }
    const matching = matchingEntries();
    for (const canvas of grid.querySelectorAll('canvas')) observed.unobserve(canvas);
    grid.replaceChildren(...matching.slice(0, filter.limit).map(entryCard));
    count.textContent = `${matching.length} 个教程`;
    empty.hidden = matching.length > 0;
    more.hidden = filter.limit >= matching.length;
    projects.hidden = filter.format !== '开源数据';
    return matching.length;
  }

  search.addEventListener('input', () => { filter.query = search.value; update(); });
  difficulty.addEventListener('change', () => { filter.difficulty = difficulty.value; update(); });
  get('clear-filters').addEventListener('click', () => {
    search.value = '';
    difficulty.value = '';
    Object.assign(filter, { category: categories[0], difficulty: '', format: formats[0], query: '' });
    update();
    search.focus();
  });
  more.addEventListener('click', () => {
    const next = filter.limit;
    filter.limit += pageSize;
    update(false);
    grid.children[next]?.querySelector('a')?.focus();
  });

  update();
  return {
    show() {
      requestAnimationFrame(() => {
        for (const canvas of get('library-view').querySelectorAll('canvas')) draw(canvas);
      });
    },
  };
}
