import {
  computeSaju, pillarList, tenGod, elementCounts, branchMainStem, stemElement, branchElement,
  STEMS, BRANCHES, STEMS_KO, BRANCHES_KO, ELEMENTS, ELEMENTS_HANJA,
} from './saju.js';
import { checkSinsal } from './sinsal.js';
import { compatibility } from './match.js';
import { IDOLS, KINDS } from './idols.js';
import { portraits } from './portraits.js';
import { photoCredits } from './photo-credits.js';
import { drawCard, cardText } from './share.js';

const $ = (id) => document.getElementById(id);

function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v;
    else el[k] = v;
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

const parseDate = (s) => {
  const [year, month, day] = s.split('-').map(Number);
  return { year, month, day };
};

// 아이돌 사주는 한 번만 계산해 둔다.
const idols = IDOLS.map((i, n) => {
  const saju = computeSaju(parseDate(i.birth));
  return { ...i, id: n, saju, sinsal: checkSinsal(saju).filter((s) => s.has).map((s) => s.key) };
});

let me = null;

function renderPillars(saju) {
  const order = [...pillarList(saju)].reverse(); // 시·일·월·연 순으로 보여 준다
  $('pillars').replaceChildren(...order.map(({ key, label, p }) => {
    const isMe = key === 'day';
    const stemGod = isMe ? '나' : tenGod(saju.day.stem, p.stem);
    const branchGod = tenGod(saju.day.stem, branchMainStem(p.branch));
    return h('div', { class: `pillar${isMe ? ' me' : ''}` },
      h('div', { class: 'label' }, label),
      h('div', { class: 'god' }, stemGod),
      h('div', { class: `char e${stemElement(p.stem)}` }, STEMS[p.stem]),
      h('div', { class: `char e${branchElement(p.branch)}` }, BRANCHES[p.branch]),
      h('div', { class: 'god' }, branchGod),
      h('div', { class: 'ko' }, p.ko),
    );
  }));
  $('warnings').replaceChildren(...saju.warnings.map((w) => h('li', {}, w)));
}

function renderElements(saju) {
  const counts = elementCounts(saju);
  const total = counts.reduce((a, b) => a + b, 0);
  $('elements').replaceChildren(...counts.map((c, i) => {
    const fill = h('i');
    fill.style.width = `${(c / total) * 100}%`;
    return h('div', { class: `erow e${i}` }, h('span', {}, `${ELEMENTS[i]} ${ELEMENTS_HANJA[i]}`), h('div', { class: 'bar' }, fill), h('span', {}, c));
  }));
  const none = counts.map((c, i) => (c === 0 ? ELEMENTS[i] : null)).filter(Boolean);
  const max = Math.max(...counts);
  const most = counts.map((c, i) => (c === max ? ELEMENTS[i] : null)).filter(Boolean);
  $('elementNote').textContent = `겉으로 드러난 ${total}글자 기준이에요. 가장 많은 기운은 ${most.join('·')}${none.length ? `, 안 보이는 기운은 ${none.join('·')}` : ''}이에요.${none.length ? ' 없다고 성격까지 정해지는 건 아니에요.' : ''}`;
}

function renderSinsal(saju) {
  const list = checkSinsal(saju);
  const has = list.filter((s) => s.has);
  $('sinsalSummary').textContent = has.length
    ? `${list.length}가지 중 ${has.length}가지가 있어요: ${has.map((s) => s.name).join(', ')}`
    : `${list.length}가지 중 해당하는 살이 없어요. 담백한 사주예요.`;
  const sorted = [...has, ...list.filter((s) => !s.has)];
  $('sinsal').replaceChildren(...sorted.map((s) => h('div', { class: `sal${s.has ? ' has' : ''}` },
    h('div', { class: 'top' }, h('span', { class: 'name' }, s.name), h('span', { class: 'hanja' }, s.hanja), h('span', { class: 'badge' }, s.has ? '있어요' : '없어요')),
    s.has ? h('p', {}, s.good) : null,
    s.has ? h('p', {}, `활용법: ${s.tip}`) : null,
    s.has ? h('p', { class: 'where' }, `근거: ${s.where.join(' / ')}`) : h('p', { class: 'rule' }, `기준: ${s.rule}`),
  )));
  return has;
}

// 받침 유무에 따라 '이에요/예요'를 고른다.
const copula = (word) => (((word.charCodeAt(word.length - 1) - 0xac00) % 28) ? '이에요' : '예요');
const MAX_CHIPS = 12;

function portrait(i, fallback = false) {
  const src = portraits[i.group + '/' + i.name];
  if (!src && !fallback) return null;
  const frame = h('span', { class: 'portrait' }, i.name[0]);
  frame.setAttribute('aria-hidden', 'true');
  if (src) {
    const img = h('img', { alt: '', loading: 'lazy', src });
    img.onerror = () => img.remove();
    frame.append(img);
  }
  return frame;
}

const chip = (i) => h('span', { class: 'chip' }, portrait(i), i.name, h('small', {}, i.group));

function renderTwins(saju, has) {
  const groups = [];
  const sameDay = idols.filter((i) => i.saju.day.idx === saju.day.idx);
  groups.push({ title: `나와 같은 ${saju.day.ko}일주`, list: sameDay, empty: '아직 등록된 아이돌 중에는 없어요. 희귀한 일주네요.' });
  const sameStem = idols.filter((i) => i.saju.day.stem === saju.day.stem && i.saju.day.idx !== saju.day.idx);
  groups.push({ title: `같은 일간 ${STEMS_KO[saju.day.stem]}(${STEMS[saju.day.stem]})`, list: sameStem, empty: '아직 등록된 아이돌 중에는 없어요.' });
  for (const s of has) {
    groups.push({ title: `같은 ${s.name}`, list: idols.filter((i) => i.sinsal.includes(s.key)), empty: '아직 등록된 아이돌 중에는 없어요.' });
  }
  $('twins').replaceChildren(...groups.map((g) => h('div', { class: 'group' },
    h('h3', {}, `${g.title}${g.list.length ? ` · ${g.list.length}명` : ''}`),
    g.list.length ? h('div', { class: 'chips' }, g.list.slice(0, MAX_CHIPS).map(chip), g.list.length > MAX_CHIPS ? h('span', { class: 'chip more' }, `외 ${g.list.length - MAX_CHIPS}명`) : null) : h('p', { class: 'empty' }, g.empty),
  )));
}

// 최애 고르기 상태: 분류 탭, 검색어, 고른 사람
let kind = KINDS[0].key;
let query = '';
let pickedId = null;

function renderMatch() {
  const idol = idols.find((i) => i.id === pickedId);
  if (!me || !idol) { $('match').replaceChildren(); return; }
  const r = compatibility(me, idol.saju);
  const s = idol.saju;
  $('match').replaceChildren(...[
    h('p', { class: 'idolp' }, portrait(idol), `${idol.group} ${idol.name} · ${idol.birth.replaceAll('-', '.')} · ${s.year.hanja} ${s.month.hanja} ${s.day.hanja} (${s.day.ko}일주)`),
    h('div', { class: 'score' }, h('b', {}, r.score), h('span', {}, `점 · ${r.verdict}`)),
    r.sameDayPillar ? h('p', { class: 'sub' }, '일주가 완전히 같아요. 60분의 1 확률이에요.') : null,
    h('ul', { class: 'steps' }, r.steps.map((st) => h('li', {}, h('span', { class: 't' }, st.title), st.text))),
    h('p', { class: 'hint' }, '점수는 일간의 합·상생, 일지의 합·충, 십성을 더한 재미용 수치예요.'),
  ].filter(Boolean));
}

// 검색은 띄어쓰기와 대소문자를 무시한다.
const norm = (s) => s.toLowerCase().replace(/\s+/g, '');

function renderTabs() {
  $('kindTabs').replaceChildren(...KINDS.map((k) => {
    const b = h('button', { type: 'button', class: query ? 'dim' : '' }, k.label);
    b.setAttribute('aria-pressed', String(!query && k.key === kind));
    b.addEventListener('click', () => {
      kind = k.key;
      query = '';
      $('idolSearch').value = '';
      renderPicker();
    });
    return b;
  }));
}

function renderPicker() {
  renderTabs();
  const q = norm(query);
  // 검색어가 있으면 분류와 상관없이 전체에서 찾는다.
  const list = q ? idols.filter((i) => norm(i.name).includes(q) || norm(i.group).includes(q)) : idols.filter((i) => i.kind === kind);
  if (!list.length) {
    $('idolList').replaceChildren(h('p', { class: 'empty' }, q ? `'${query.trim()}'에 맞는 사람이 없어요.` : '아직 등록된 사람이 없어요.'));
    return;
  }
  const byGroup = new Map();
  for (const i of list) {
    if (!byGroup.has(i.group)) byGroup.set(i.group, []);
    byGroup.get(i.group).push(i);
  }
  const groups = [...byGroup].sort((a, b) => a[0].localeCompare(b[0], 'ko'));
  $('idolList').replaceChildren(...groups.flatMap(([group, members]) => [
    h('h3', {}, group),
    h('div', { class: 'chips' }, members.map((i) => {
      const b = h('button', { type: 'button' }, portrait(i), i.name);
      b.setAttribute('aria-pressed', String(i.id === pickedId));
      b.addEventListener('click', () => {
        pickedId = i.id;
        renderPicker();
        renderMatch();
      });
      return b;
    })),
  ]));
}

function initPicker() {
  $('idolSearch').addEventListener('input', (e) => {
    query = e.target.value;
    renderPicker();
  });
  renderPicker();
}

// 고른 사람의 궁합 풀이로 이동한다.
function showMatch(i) {
  pickedId = i.id;
  query = $('idolSearch').value = i.name;
  renderPicker();
  renderMatch();
  $('match').scrollIntoView({ block: 'center', behavior: 'smooth' });
}

// 여돌·남돌 TOP 1. 동점이면 사진이 있는 사람, 그다음 등록 순서로 한 명을 대표로 보여 준다.
const TOP1 = [
  { key: 'f-idol', label: '여돌 TOP 1' },
  { key: 'm-idol', label: '남돌 TOP 1' },
];

function top1Of(t) {
  const ranked = idols.filter((i) => i.kind === t.key).map((i) => ({ ...i, r: compatibility(me, i.saju) }));
  const max = Math.max(...ranked.map((i) => i.r.score));
  const tied = ranked.filter((i) => i.r.score === max);
  return { i: tied.find((x) => portraits[x.group + '/' + x.name]) || tied[0], tied };
}

function renderTop1() {
  if (!me) return;
  $('top1').replaceChildren(...TOP1.map((t) => {
    const { i, tied } = top1Of(t);
    const btn = h('button', { type: 'button', class: 'top1card' },
      h('span', { class: 'rank' }, t.label),
      portrait(i, true),
      h('strong', {}, i.name),
      h('small', {}, i.group),
      h('b', {}, `${i.r.score}점`),
      h('span', { class: 'verdict' }, i.r.verdict),
      tied.length > 1 ? h('span', { class: 'tie' }, `공동 1위 ${tied.length}명`) : null,
    );
    btn.setAttribute('aria-label', `${t.label}: ${i.group} ${i.name}, ${i.r.score}점, ${i.r.verdict}. 궁합 풀이 보기`);
    btn.addEventListener('click', () => showMatch(i));
    return btn;
  }));
}

// 순위 더 보기: 범위를 전체·여자·남자 아이돌 중에서 고른다. 결과 카드에는 같은 일주 아이돌과 여돌·남돌 TOP 1을 넣는다.
const CARD_KINDS = [
  { key: 'all', label: '전체', text: '아이돌', test: (i) => i.kind.endsWith('idol') },
  { key: 'f', label: '여자 아이돌', text: '여자 아이돌', test: (i) => i.kind === 'f-idol' },
  { key: 'm', label: '남자 아이돌', text: '남자 아이돌', test: (i) => i.kind === 'm-idol' },
];
let cardKind = 'all';
let cardHas = [];

function renderCard() {
  if (!me) return;
  const range = CARD_KINDS.find((k) => k.key === cardKind);
  $('cardKind').replaceChildren(...CARD_KINDS.map((k) => {
    const b = h('button', { type: 'button' }, k.label);
    b.setAttribute('aria-pressed', String(k.key === cardKind));
    b.addEventListener('click', () => {
      cardKind = k.key;
      renderCard();
    });
    return b;
  }));
  const ranked = idols.filter(range.test)
    .map((i) => ({ ...i, score: compatibility(me, i.saju).score }))
    .sort((a, b) => b.score - a.score);
  const winners = ranked.filter(i => i.score === ranked[0].score);
  const leader = i => {
    const btn = h('button', { type: 'button', class: 'leader' }, portrait(i, true),
      h('span', {}, h('small', {}, i.group), h('strong', {}, i.name)),
      h('b', {}, i.score + '점 ›'));
    btn.addEventListener('click', () => showMatch(i));
    return btn;
  };
  $('leaders').replaceChildren(
    h('p', { class: 'hint' }, (winners.length > 1 ? '공동 1위 ' + winners.length + '명' : '1위') + ' · 이름을 누르면 궁합 풀이를 볼 수 있어요.'),
    ...winners.slice(0, 3).map(leader));
  if (winners.length > 3) $('leaders').append(h('details', {},
    h('summary', {}, '공동 1위 ' + (winners.length - 3) + '명 더 보기'), ...winners.slice(3).map(leader)));
  const data = {
    saju: me,
    sinsal: cardHas.map((s) => s.name),
    twins: idols.filter((i) => i.saju.day.idx === me.day.idx).map((i) => i.name),
    top1: TOP1.map((t) => {
      const { i } = top1Of(t);
      const key = i.group + '/' + i.name;
      return { label: t.label, name: i.name, group: i.group, score: i.r.score, src: portraits[key], credit: photoCredits[key] };
    }),
  };
  drawCard($('shareCard'), data);
  $('shareCard').setAttribute('aria-label', cardText(data));
  $('shareNote').hidden = true;
  // 사진은 다 불러온 뒤에 다시 그린다. 출처를 적을 수 없는 사진은 넣지 않는다.
  const turn = ++cardTurn;
  Promise.all(data.top1.map((b) => (b.src && b.credit ? loadImage(b.src) : null))).then((imgs) => {
    if (turn !== cardTurn || !imgs.some(Boolean)) return;
    data.top1.forEach((b, n) => { b.img = imgs[n]; });
    drawCard($('shareCard'), data);
  });
}

let cardTurn = 0;
const loadImage = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
});

const cardBlob = () => new Promise((resolve) => $('shareCard').toBlob(resolve, 'image/png'));
const cardFile = async () => new File([await cardBlob()], '새싹사주-결과.png', { type: 'image/png' });

function note(msg) {
  $('shareNote').textContent = msg;
  $('shareNote').hidden = false;
}

function initShare() {
  $('saveCard').addEventListener('click', async () => {
    const url = URL.createObjectURL(await cardBlob());
    const a = h('a', { href: url, download: '새싹사주-결과.png' });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    note('저장했어요. 안 보이면 카드를 길게 눌러 저장해 보세요.');
  });
  // 파일 공유를 지원하는 기기(주로 휴대폰)에서만 버튼을 보여 준다.
  const probe = new File([''], 'a.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [probe] })) {
    $('shareBtn').hidden = false;
    $('shareBtn').addEventListener('click', async () => {
      try {
        await navigator.share({ files: [await cardFile()], text: $('shareCard').getAttribute('aria-label') });
      } catch (err) {
        if (err.name !== 'AbortError') note('공유를 열지 못했어요. 이미지로 저장해서 올려 주세요.');
      }
    });
  }
}

function showError(msg) {
  $('formError').textContent = msg;
  $('formError').hidden = !msg;
}

$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  const date = $('birth').value;
  if (!date) return showError('생년월일을 입력해 주세요.');
  const birth = parseDate(date);
  if (!(birth.year >= 1930 && birth.year <= 2030)) return showError('1930년부터 2030년 사이의 날짜만 볼 수 있어요.');
  const time = $('time').value;
  if (time) {
    const [hh, mm] = time.split(':').map(Number);
    birth.hour = hh;
    birth.minute = mm;
  }
  showError('');
  me = computeSaju(birth);
  const e0 = stemElement(me.day.stem);
  $('dayTitle').textContent = `${me.day.ko}일주 ${me.day.hanja}`;
  $('daySub').textContent = `나를 뜻하는 글자(일간)는 ${STEMS_KO[me.day.stem]}${ELEMENTS[e0]}(${STEMS[me.day.stem]}${ELEMENTS_HANJA[e0]}), 그 아래 글자(일지)는 ${BRANCHES_KO[me.day.branch]}(${BRANCHES[me.day.branch]})${copula(BRANCHES_KO[me.day.branch])}.`;
  renderPillars(me);
  renderElements(me);
  const has = renderSinsal(me);
  renderTwins(me, has);
  cardHas = has;
  renderTop1();
  renderCard();
  renderMatch();
  $('result').hidden = false;
  $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

initPicker();
initShare();
