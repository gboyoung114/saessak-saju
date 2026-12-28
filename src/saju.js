// 만세력 계산: 양력 생년월일(+선택: 태어난 시간)에서 사주 기둥을 뽑는다.
// 해는 입춘에, 달은 12절기에 바뀐다. 절기 시각은 terms.js의 표를 쓴다.
import { TERM_FIRST_YEAR, TERM_LAST_YEAR, TERM_MINUTES } from './terms.js';

export const STEMS = [...'甲乙丙丁戊己庚辛壬癸'];
export const STEMS_KO = [...'갑을병정무기경신임계'];
export const BRANCHES = [...'子丑寅卯辰巳午未申酉戌亥'];
export const BRANCHES_KO = [...'자축인묘진사오미신유술해'];
export const ELEMENTS = ['목', '화', '토', '금', '수'];
export const ELEMENTS_HANJA = ['木', '火', '土', '金', '水'];
export const TERM_NAMES = ['소한', '입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설'];

export const stemElement = (s) => Math.floor(s / 2);
const BRANCH_ELEMENT = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
export const branchElement = (b) => BRANCH_ELEMENT[b];
// 지지 속 본기(가장 강한 숨은 천간)
const BRANCH_MAIN_STEM = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8];
export const branchMainStem = (b) => BRANCH_MAIN_STEM[b];

const mod = (n, m) => ((n % m) + m) % m;

/** 기둥 하나. idx는 육십갑자 순번(甲子=0). */
export function pillar(idx) {
  const stem = idx % 10;
  const branch = idx % 12;
  return {
    idx, stem, branch,
    hanja: STEMS[stem] + BRANCHES[branch],
    ko: STEMS_KO[stem] + BRANCHES_KO[branch],
  };
}

export function pillarFromHanja(hanja) {
  const s = STEMS.indexOf(hanja[0]);
  const b = BRANCHES.indexOf(hanja[1]);
  for (let i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return pillar(i);
  throw new Error(`없는 간지: ${hanja}`);
}

function julianDayNumber(y, m, d) {
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}

const ymd = (y, m, d) => y * 10000 + m * 100 + d;

/** 그 날짜에 한국 시계가 UTC보다 몇 분 앞섰는지. 표준시 변경과 1987·88년 서머타임을 반영한다. */
export function koreaOffsetMinutes(y, m, d) {
  const n = ymd(y, m, d);
  let off = 540;
  if (n < 19120101) off = 510;
  else if (n >= 19540321 && n <= 19610809) off = 510;
  if ((n >= 19870510 && n <= 19871010) || (n >= 19880508 && n <= 19881008)) off += 60;
  return off;
}

/** 1948~1960년 여름에도 서머타임이 있었지만 반영하지 않는다. 그 구간이면 true. */
function unhandledDst(y, m) {
  return ((y >= 1948 && y <= 1951) || (y >= 1955 && y <= 1960)) && m >= 5 && m <= 9;
}

function lastTermAtOrBefore(utcMin) {
  let lo = 0;
  let hi = TERM_MINUTES.length - 1;
  if (utcMin < TERM_MINUTES[0]) return -1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (TERM_MINUTES[mid] <= utcMin) lo = mid; else hi = mid - 1;
  }
  return lo;
}

/**
 * @param {{year:number, month:number, day:number, hour?:number|null, minute?:number}} birth 양력, 한국 시각
 * @returns 연·월·일(·시) 기둥과 경계 경고
 */
export function computeSaju(birth) {
  const { year, month, day } = birth;
  const hasTime = birth.hour !== null && birth.hour !== undefined;
  const hour = hasTime ? birth.hour : 12;
  const minute = hasTime ? birth.minute || 0 : 0;
  if (year < TERM_FIRST_YEAR + 1 || year > TERM_LAST_YEAR - 1) throw new RangeError('지원하지 않는 연도');

  const offset = koreaOffsetMinutes(year, month, day);
  const dayStartUtc = Date.UTC(year, month - 1, day) / 60000 - offset;
  const momentUtc = dayStartUtc + hour * 60 + minute;

  const k = lastTermAtOrBefore(momentUtc);
  const termIdx = k % 12;
  const termYear = TERM_FIRST_YEAR + Math.floor(k / 12);
  const sajuYear = termIdx >= 1 ? termYear : termYear - 1;
  const yearP = pillar(mod(sajuYear - 4, 60));

  const monthBranch = (termIdx + 1) % 12;
  const monthOrder = mod(monthBranch - 2, 12); // 寅월 = 0
  const monthStem = ((yearP.stem % 5) * 2 + 2 + monthOrder) % 10;
  const monthP = pillarFromHanja(STEMS[monthStem] + BRANCHES[monthBranch]);

  // 밤 11시부터는 다음 날 자시로 본다(전통 방식).
  const lateNight = hasTime && hour === 23;
  const dayP = pillar(mod(julianDayNumber(year, month, day) + 49 + (lateNight ? 1 : 0), 60));

  let hourP = null;
  if (hasTime) {
    const hb = Math.floor((hour + 1) / 2) % 12;
    hourP = pillarFromHanja(STEMS[((dayP.stem % 5) * 2 + hb) % 10] + BRANCHES[hb]);
  }

  // 태어난 날 안에 절기가 바뀌면, 시간에 따라 월주(입춘이면 연주까지)가 달라진다.
  const warnings = [];
  const inDay = [k, k + 1].filter((i) => i >= 0 && i < TERM_MINUTES.length && TERM_MINUTES[i] >= dayStartUtc && TERM_MINUTES[i] < dayStartUtc + 1440);
  if (inDay.length) {
    const t = inDay[0];
    const local = TERM_MINUTES[t] - dayStartUtc;
    const name = TERM_NAMES[t % 12];
    const at = `${String(Math.floor(local / 60)).padStart(2, '0')}:${String(local % 60).padStart(2, '0')}`;
    const what = t % 12 === 1 ? '연주와 월주' : '월주';
    if (!hasTime) warnings.push(`태어난 날이 ${name}(${at}) 당일이에요. 시간을 모르면 ${what}가 달라질 수 있어 낮 12시 기준으로 계산했어요.`);
    else if (Math.abs(hour * 60 + minute - local) <= 20) warnings.push(`${name}(${at}) 시각과 20분 이내라 ${what}가 달라질 수 있어요.`);
  }
  if (lateNight) warnings.push('밤 11시 이후 출생은 다음 날 자시로 계산했어요. 학파에 따라 당일로 보기도 해요.');
  if (hasTime && unhandledDst(year, month)) warnings.push('1948~1960년 여름의 서머타임은 반영하지 않았어요. 시주가 한 칸 다를 수 있어요.');

  return { year: yearP, month: monthP, day: dayP, hour: hourP, hasTime, warnings };
}

export function pillarList(saju) {
  const list = [
    { key: 'year', label: '연주', p: saju.year },
    { key: 'month', label: '월주', p: saju.month },
    { key: 'day', label: '일주', p: saju.day },
  ];
  if (saju.hour) list.push({ key: 'hour', label: '시주', p: saju.hour });
  return list;
}

const TEN_GODS = [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']];

/** 일간(dayStem)에게 다른 천간(stem)이 어떤 십성인지. */
export function tenGod(dayStem, stem) {
  const rel = mod(stemElement(stem) - stemElement(dayStem), 5);
  return TEN_GODS[rel][dayStem % 2 === stem % 2 ? 0 : 1];
}

/** 겉으로 드러난 글자(천간+지지)의 오행 개수. [목, 화, 토, 금, 수] */
export function elementCounts(saju) {
  const c = [0, 0, 0, 0, 0];
  for (const { p } of pillarList(saju)) {
    c[stemElement(p.stem)]++;
    c[branchElement(p.branch)]++;
  }
  return c;
}
