// 최애 궁합: 채널의 "최애랑 나랑 사주 궁합 보는 법" 4단계를 그대로 따른다.
// 1) 세 기둥 뽑기 2) 일간의 합·상생 3) 일지의 육합·반합·충 4) 최애 일간이 내게 어떤 십성인지
import { STEMS, BRANCHES, STEMS_KO, BRANCHES_KO, ELEMENTS, stemElement, tenGod } from './saju.js';

// 받침 유무에 따라 조사를 고른다. josa('금', '이', '가') → '금이'
const josa = (word, withFinal, without) => word + (((word.charCodeAt(word.length - 1) - 0xac00) % 28) ? withFinal : without);

const pairKey = (a, b) => [a, b].sort().join('');
const STEM_HAP = new Set(['甲己', '乙庚', '丙辛', '丁壬', '戊癸'].map((p) => pairKey(p[0], p[1])));
const YUKHAP = new Set(['子丑', '寅亥', '卯戌', '辰酉', '巳申', '午未'].map((p) => pairKey(p[0], p[1])));
const CHUNG = new Set(['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'].map((p) => pairKey(p[0], p[1])));
const WONJIN = new Set(['子未', '丑午', '寅酉', '卯申', '辰亥', '巳戌'].map((p) => pairKey(p[0], p[1])));
const SAMHAP = ['申子辰', '亥卯未', '寅午戌', '巳酉丑'];

const TEN_GOD_FAN = {
  비견: '나랑 닮은 사람. 친구 같은 최애예요.',
  겁재: '닮았는데 자꾸 경쟁심이 생기는 최애예요.',
  식신: '보고 있으면 표현하고 싶어지는 최애. 팬아트·후기가 술술 나와요.',
  상관: '말이 많아지게 만드는 최애. 주접이 터지는 조합이에요.',
  편재: '지갑이 열리는 최애. 덕질로 채우고 싶은 마음이 커요.',
  정재: '꾸준히 아끼고 챙기게 되는 최애예요.',
  편관: '긴장하게 만드는 최애. 카리스마에 눌리는 조합이에요.',
  정관: '존경하게 되는 최애. 본받고 싶은 사람이에요.',
  편인: '나만 아는 매력을 발견하게 되는 최애예요.',
  정인: '위로받고 배우게 되는 최애. 보면 마음이 편해져요.',
};

function stemStep(me, idol) {
  const a = STEMS[me.day.stem];
  const b = STEMS[idol.day.stem];
  const label = `${STEMS_KO[me.day.stem]}(${a}) · ${STEMS_KO[idol.day.stem]}(${b})`;
  if (STEM_HAP.has(pairKey(a, b))) return { score: 30, title: '천간합', text: `${label}: 서로 끌리는 합의 짝이에요.` };
  const rel = (stemElement(idol.day.stem) - stemElement(me.day.stem) + 5) % 5;
  const e = (s) => ELEMENTS[stemElement(s)];
  if (rel === 0) return { score: 18, title: '같은 오행', text: `${label}: 둘 다 ${e(me.day.stem)}. 결이 비슷해요.` };
  if (rel === 1) return { score: 22, title: '상생', text: `${label}: 내 ${josa(e(me.day.stem), '이', '가')} 최애의 ${josa(e(idol.day.stem), '을', '를')} 키워 줘요. 내가 주는 쪽이에요.` };
  if (rel === 4) return { score: 22, title: '상생', text: `${label}: 최애의 ${josa(e(idol.day.stem), '이', '가')} 내 ${josa(e(me.day.stem), '을', '를')} 키워 줘요. 내가 받는 쪽이에요.` };
  if (rel === 2) return { score: 12, title: '상극', text: `${label}: 내가 최애를 다루려는 기운이에요. 소유욕 주의.` };
  return { score: 10, title: '상극', text: `${label}: 최애에게 눌리는 기운이에요. 긴장감 있는 조합이에요.` };
}

function branchStep(me, idol) {
  const a = BRANCHES[me.day.branch];
  const b = BRANCHES[idol.day.branch];
  const label = `${BRANCHES_KO[me.day.branch]}(${a}) · ${BRANCHES_KO[idol.day.branch]}(${b})`;
  const k = pairKey(a, b);
  if (a === b) return { score: 20, title: '같은 일지', text: `${label}: 같은 글자예요. 생활 리듬이 닮았어요.` };
  if (YUKHAP.has(k)) return { score: 30, title: '육합', text: `${label}: 딱 맞물리는 짝이에요.` };
  if (SAMHAP.some((g) => g.includes(a) && g.includes(b))) return { score: 25, title: '반합', text: `${label}: 같은 방향을 보는 짝이에요.` };
  if (CHUNG.has(k)) return { score: 6, title: '충', text: `${label}: 정반대 글자예요. 부딪히지만 그만큼 자극이 커요.` };
  if (WONJIN.has(k)) return { score: 8, title: '원진', text: `${label}: 서로 어긋나는 짝이에요. 애증이 섞이기 쉬워요.` };
  return { score: 15, title: '무난', text: `${label}: 특별한 합이나 충이 없어요. 편안한 거리예요.` };
}

function tenGodStep(me, idol) {
  const god = tenGod(me.day.stem, idol.day.stem);
  const score = { 식신: 30, 상관: 28, 편재: 28, 정재: 28, 정인: 26, 정관: 24, 비견: 22, 편인: 22, 편관: 18, 겁재: 16 }[god];
  return { score, title: god, text: `최애의 일간은 나에게 ${god}. ${TEN_GOD_FAN[god]}` };
}

/** 합계 점수(40~99)와 단계별 설명. 재미용 수치다. */
export function compatibility(me, idol) {
  const steps = [stemStep(me, idol), branchStep(me, idol), tenGodStep(me, idol)];
  const raw = steps.reduce((n, s) => n + s.score, 0); // 32~90
  const bonus = me.day.idx === idol.day.idx ? 6 : 0;
  const score = Math.min(99, Math.round(40 + ((raw - 32) / 58) * 53) + bonus);
  const verdict = score >= 85 ? '찰떡 케미' : score >= 70 ? '잘 맞는 편' : score >= 55 ? '무난한 케미' : '자극적인 케미';
  return { score, verdict, steps, sameDayPillar: me.day.idx === idol.day.idx };
}
