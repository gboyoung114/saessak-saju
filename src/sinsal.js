// 신살 체크. 기준은 새싹사주 채널 영상에서 설명한 방식과 맞춘다.
import { BRANCHES, STEMS, pillarList } from './saju.js';

const B = (ch) => BRANCHES.indexOf(ch);
const S = (ch) => STEMS.indexOf(ch);

// 삼합 묶음: 寅午戌, 巳酉丑, 申子辰, 亥卯未
const TRIAD = [
  { members: '寅午戌', dohwa: '卯', hwagae: '戌', yeokma: '申' },
  { members: '巳酉丑', dohwa: '午', hwagae: '丑', yeokma: '亥' },
  { members: '申子辰', dohwa: '酉', hwagae: '辰', yeokma: '寅' },
  { members: '亥卯未', dohwa: '子', hwagae: '未', yeokma: '巳' },
];
const triadOf = (branch) => TRIAD.find((t) => t.members.includes(BRANCHES[branch]));

/** 연지·일지를 기준으로, 짝이 되는 글자가 "다른 자리"에 있는지 찾는다. */
function triadHits(saju, kind) {
  const list = pillarList(saju);
  const hits = [];
  for (const base of list.filter((x) => x.key === 'year' || x.key === 'day')) {
    const target = B(triadOf(base.p.branch)[kind]);
    for (const other of list) {
      if (other.key !== base.key && other.p.branch === target) {
        hits.push(`${base.label.replace('주', '지')} ${BRANCHES[base.p.branch]} 기준, ${other.label}의 ${BRANCHES[target]}`);
      }
    }
  }
  return [...new Set(hits)];
}

const BAEKHO = ['甲辰', '乙未', '丙戌', '丁丑', '戊辰', '壬戌', '癸丑'];
const GOEGANG = ['庚辰', '庚戌', '壬辰', '戊戌'];
const HONGYEOM = { 甲: '午', 乙: '午', 丙: '寅', 丁: '未', 戊: '辰', 己: '辰', 庚: '戌', 辛: '酉', 壬: '子', 癸: '申' };
const CHEONEUL = { 甲: '丑未', 戊: '丑未', 庚: '丑未', 乙: '子申', 己: '子申', 丙: '亥酉', 丁: '亥酉', 辛: '寅午', 壬: '巳卯', 癸: '巳卯' };
const HYEONCHIM = '甲辛卯午申';

export const SINSAL = [
  {
    key: 'baekho', name: '백호살', hanja: '白虎殺',
    rule: '태어난 날 두 글자(일주)가 甲辰·乙未·丙戌·丁丑·戊辰·壬戌·癸丑 중 하나',
    good: '강하게 뭉친 기운. 추진력과 결단력, 위기에서의 순발력으로 읽어요.',
    tip: '몸을 쓰는 운동으로 열을 먼저 빼 주면 좋아요.',
    check: (saju) => (BAEKHO.includes(saju.day.hanja) ? [`일주 ${saju.day.hanja}`] : []),
  },
  {
    key: 'goegang', name: '괴강살', hanja: '魁罡殺',
    rule: '일주가 庚辰·庚戌·壬辰·戊戌 중 하나 (학파에 따라 戊辰·壬戌 포함)',
    good: '큰 그릇과 리더의 기운. 기준이 뚜렷하고 위기 앞에서 중심을 잡아요.',
    tip: '강한 기준이 고집으로 보이지 않게, 결정 이유를 말로 나눠 보세요.',
    check: (saju) => (GOEGANG.includes(saju.day.hanja) ? [`일주 ${saju.day.hanja}`] : []),
  },
  {
    key: 'dohwa', name: '도화살', hanja: '桃花殺',
    rule: '연지·일지의 삼합 기준으로 卯·午·酉·子 짝 글자가 사주에 있을 때',
    good: '복숭아꽃처럼 시선을 끄는 매력. 사람을 모으는 힘이에요.',
    tip: '주목받는 자리에서 쓸수록 빛나요.',
    check: (saju) => triadHits(saju, 'dohwa'),
  },
  {
    key: 'hongyeom', name: '홍염살', hanja: '紅艶殺',
    rule: '일간 기준으로 짝이 되는 지지가 사주에 있을 때 (예: 甲·乙 → 午)',
    good: '붉은 노을처럼 여운이 남는 끌림. 분위기로 기억되는 타입이에요.',
    tip: '표정과 말투가 무기예요.',
    check: (saju) => {
      const target = HONGYEOM[STEMS[saju.day.stem]];
      return pillarList(saju).filter((x) => BRANCHES[x.p.branch] === target).map((x) => `일간 ${STEMS[saju.day.stem]} 기준, ${x.label}의 ${target}`);
    },
  },
  {
    key: 'hwagae', name: '화개살', hanja: '華蓋殺',
    rule: '연지·일지의 삼합 기준으로 辰·戌·丑·未 창고 글자가 사주에 있을 때',
    good: '혼자 파고드는 예술·몰입의 기운. 덕질과 창작에 강해요.',
    tip: '혼자만의 시간을 죄책감 없이 확보하세요.',
    check: (saju) => triadHits(saju, 'hwagae'),
  },
  {
    key: 'yeokma', name: '역마살', hanja: '驛馬殺',
    rule: '연지·일지의 삼합 기준으로 寅·申·巳·亥 짝 글자가 사주에 있을 때',
    good: '움직일수록 풀리는 기운. 이동, 여행, 새로운 무대와 잘 맞아요.',
    tip: '한자리에 묶이기보다 활동 반경을 넓혀 보세요.',
    check: (saju) => triadHits(saju, 'yeokma'),
  },
  {
    key: 'hyeonchim', name: '현침살', hanja: '懸針殺',
    rule: '뾰족한 글자(甲·辛·卯·午·申)가 일주를 포함해 2개 이상일 때 (학파마다 기준이 달라요)',
    good: '바늘처럼 예리한 관찰력과 표현. 디테일을 짚는 말솜씨예요.',
    tip: '날카로운 말은 칭찬에 먼저 써 보세요.',
    check: (saju) => {
      const inDay = [STEMS[saju.day.stem], BRANCHES[saju.day.branch]].filter((c) => HYEONCHIM.includes(c));
      const all = pillarList(saju).flatMap((x) => [STEMS[x.p.stem], BRANCHES[x.p.branch]]).filter((c) => HYEONCHIM.includes(c));
      return inDay.length && all.length >= 2 ? [`뾰족한 글자 ${all.join('·')}`] : [];
    },
  },
  {
    key: 'cheoneul', name: '천을귀인', hanja: '天乙貴人',
    rule: '일간 기준으로 귀인 지지가 사주에 있을 때 (예: 甲·戊·庚 → 丑·未)',
    good: '어려울 때 도와주는 사람이 나타난다는 길한 별이에요.',
    tip: '도움을 받으면 꼭 돌려주세요. 귀인은 주고받으며 커져요.',
    check: (saju) => {
      const targets = CHEONEUL[STEMS[saju.day.stem]];
      return pillarList(saju).filter((x) => targets.includes(BRANCHES[x.p.branch])).map((x) => `일간 ${STEMS[saju.day.stem]} 기준, ${x.label}의 ${BRANCHES[x.p.branch]}`);
    },
  },
];

/** 모든 신살을 검사한다. */
export function checkSinsal(saju) {
  return SINSAL.map((s) => {
    const where = s.check(saju);
    return { ...s, has: where.length > 0, where };
  });
}

export const sinsalKeys = (saju) => checkSinsal(saju).filter((s) => s.has).map((s) => s.key);
export { B as branchIndex, S as stemIndex };
