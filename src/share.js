// 결과 카드: 캔버스에 그려서 이미지로 저장·공유한다. 생일은 카드에 넣지 않는다.
// 사진·로고 없이 글자만 쓴다.
import { STEMS, BRANCHES, stemElement, branchElement } from './saju.js';

export const CARD_W = 1080;
export const CARD_H = 1350;
const FONT = '-apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", sans-serif';
const ELEMENT_COLORS = ['#2f8f4e', '#d6453d', '#b7791f', '#6b7280', '#2563a8'];
const C = { bg: '#f4f8f1', card: '#ffffff', text: '#18211a', muted: '#5c6b5f', line: '#dbe6d6', accent: '#237a40', soft: '#e6f3e3' };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// 너비를 넘으면 글자 크기를 줄여서 한 줄에 맞춘다.
function fitText(ctx, text, x, y, maxWidth, size, weight = 400) {
  let s = size;
  do {
    ctx.font = `${weight} ${s}px ${FONT}`;
    s -= 2;
  } while (ctx.measureText(text).width > maxWidth && s > 20);
  ctx.fillText(text, x, y);
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{saju: object, sinsal: string[], twins: string[], top1: {label:string, name:string, group:string, score:number}[]}} data
 */
export function drawCard(canvas, data) {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  const { saju, sinsal, twins, top1 } = data;
  const cx = CARD_W / 2;

  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = C.card;
  roundRect(ctx, 60, 60, CARD_W - 120, CARD_H - 120, 48);
  ctx.fill();
  ctx.strokeStyle = C.line;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.accent;
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText('🌱 새싹사주', cx, 150);

  ctx.fillStyle = C.muted;
  ctx.font = `600 44px ${FONT}`;
  ctx.fillText('내 사주는', cx, 240);

  // 일주 두 글자를 오행 색으로 크게
  ctx.font = `700 230px "Apple SD Gothic Neo", "Noto Serif KR", serif`;
  ctx.fillStyle = ELEMENT_COLORS[stemElement(saju.day.stem)];
  ctx.fillText(STEMS[saju.day.stem], cx - 125, 470);
  ctx.fillStyle = ELEMENT_COLORS[branchElement(saju.day.branch)];
  ctx.fillText(BRANCHES[saju.day.branch], cx + 125, 470);

  ctx.fillStyle = C.text;
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText(`${saju.day.ko}일주`, cx, 590);

  ctx.fillStyle = C.muted;
  fitText(ctx, sinsal.length ? sinsal.join(' · ') : '살 없는 담백한 사주', cx, 652, 860, 40, 600);

  // 같은 일주
  let y = 700;
  if (twins.length) {
    ctx.fillStyle = C.soft;
    roundRect(ctx, 120, y, CARD_W - 240, 130, 28);
    ctx.fill();
    ctx.fillStyle = C.muted;
    ctx.font = `600 32px ${FONT}`;
    ctx.fillText('나와 같은 일주', cx, y + 50);
    ctx.fillStyle = C.text;
    const shown = twins.slice(0, 4).join(', ') + (twins.length > 4 ? ` 외 ${twins.length - 4}명` : '');
    fitText(ctx, shown, cx, y + 102, 780, 44, 700);
    y += 160;
  }

  // 잘 맞는 아이돌: 여돌·남돌 TOP 1을 나란히
  ctx.fillStyle = C.accent;
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText('나랑 제일 잘 맞는 아이돌은', cx, y + 48);
  y += 80;
  const gap = 24;
  const boxW = (CARD_W - 240 - gap) / 2;
  const boxH = Math.min(330, CARD_H - 150 - y);
  top1.forEach((b, n) => {
    const left = 120 + n * (boxW + gap);
    const mid = left + boxW / 2;
    const row = boxH / 4.4;
    ctx.fillStyle = C.soft;
    roundRect(ctx, left, y, boxW, boxH, 28);
    ctx.fill();
    ctx.fillStyle = C.accent;
    ctx.font = `700 32px ${FONT}`;
    ctx.fillText(b.label, mid, y + row * 0.9);
    ctx.fillStyle = C.text;
    fitText(ctx, b.name, mid, y + row * 2, boxW - 40, 64, 800);
    ctx.fillStyle = C.muted;
    fitText(ctx, b.group, mid, y + row * 2.75, boxW - 40, 32, 500);
    ctx.fillStyle = C.accent;
    ctx.font = `800 60px ${FONT}`;
    ctx.fillText(`${b.score}점`, mid, y + row * 3.95);
  });

  ctx.fillStyle = C.muted;
  ctx.font = `500 30px ${FONT}`;
  ctx.fillText('유튜브 새싹사주 · 재미로 보는 사주', cx, CARD_H - 92);
}

/** 카드에 들어갈 글을 한 줄로. 이미지 대체 텍스트와 공유 문구에 쓴다. */
export function cardText(data) {
  const { saju, sinsal, twins, top1 } = data;
  const parts = [`나는 ${saju.day.ko}일주(${saju.day.hanja})`];
  if (sinsal.length) parts.push(sinsal.join(', '));
  if (twins.length) parts.push(`같은 일주: ${twins.slice(0, 4).join(', ')}`);
  parts.push(`나랑 제일 잘 맞는 아이돌: ${top1.map((b) => `${b.label} ${b.name} ${b.score}점`).join(', ')}`);
  return parts.join(' · ');
}
