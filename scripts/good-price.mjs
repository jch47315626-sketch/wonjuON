/**
 * 행정안전부 착한가격업소 현황(CSV, 공공데이터포털 3045247, 분기마다 갱신)에서 원주시만 골라
 * src/data/good-price.json 으로 저장해요. 착한가격업소는 시·군이 지정한, 값이 착한 동네 가게예요
 * (밥집·미용실·세탁소 등, 대표 메뉴와 가격이 함께 있어요).
 *
 *   1) https://www.data.go.kr/data/3045247/fileData.do 에서 CSV 내려받기 (로그인 없이 돼요)
 *   2) node scripts/good-price.mjs <내려받은 CSV 경로> [기준일 YYYY-MM-DD]
 *
 * 파일이 EUC-KR 이든 UTF-8 이든 읽어요.
 */
import { readFile, writeFile } from 'node:fs/promises';

const [, , csvPath, asOf = ''] = process.argv;
if (!csvPath) {
  console.error('사용법: node scripts/good-price.mjs <CSV 경로> [기준일 YYYY-MM-DD]');
  process.exit(1);
}

const buf = await readFile(csvPath);
let text = new TextDecoder('utf-8').decode(buf);
if (!text.includes('시군')) text = new TextDecoder('euc-kr').decode(buf);
text = text.replace(/^﻿/, '');

/** 따옴표 안의 쉼표를 지키며 CSV 한 줄을 칸으로 */
function cells(line) {
  const out = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c === '"' && line[i + 1] === '"') ((cur += '"'), i++);
      else if (c === '"') quoted = false;
      else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') (out.push(cur.trim()), (cur = ''));
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}

const lines = text.split(/\r?\n/).filter(Boolean);
const head = cells(lines[0]);
const col = (name) => head.indexOf(name);

/** 업종 → 앱의 업체 분류 */
function categoryOf(kind, menus) {
  if (/미용|이용/.test(kind)) return '미용·뷰티';
  if (/세탁/.test(kind)) return '청소·세탁';
  if (/숙박|목욕/.test(kind)) return '생활서비스';
  if (menus.some((m) => /아메리카노|라떼|커피|에스프레소|찻집|국산차/.test(m.name))) return '카페';
  if (/식|요식|베이커리/.test(kind) && !/비요식/.test(kind)) return '음식점';
  return '생활서비스';
}

/** 주소에서 동·읍·면 ("(단구동)" 이나 "문막읍") */
function dongOf(addr) {
  const paren = addr.match(/\(([^,)]+?[동가])(?:[,)])/);
  if (paren) return paren[1].replace(/\d+$/, '');
  const town = addr.match(/원주시\s+(\S+?[읍면])\s/);
  return town ? town[1] : '원주시';
}

/** 주소 끝에 붙은 가게 이름·'-'·'.' 은 빼요 */
function cleanAddress(addr, name) {
  return addr
    .replace(new RegExp(`\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`), '')
    .replace(/\s+[-.]$/, '')
    .replace(/[,\s]+$/, '')
    .trim();
}

const items = [];
for (const line of lines.slice(1)) {
  const c = cells(line);
  if (c[col('시군')] !== '원주시') continue;
  const name = c[col('업소명')];
  const kind = c[col('업종')];
  const address = cleanAddress(c[col('주소')], name);
  const menus = [1, 2, 3, 4]
    .map((n) => ({ name: c[col(`메뉴${n}`)], price: Number(c[col(`가격${n}`)]) }))
    .filter((m) => m.name && m.price > 0);
  items.push({
    id: `goodprice-${items.length + 1}`,
    name,
    kind,
    category: categoryOf(kind, menus),
    dong: dongOf(address),
    address,
    menus,
  });
}

const out = {
  source: '행정안전부 착한가격업소 현황',
  asOf,
  items,
};
await writeFile(
  new URL('../src/data/good-price.json', import.meta.url),
  JSON.stringify(out, null, 1) + '\n',
);
console.log(`착한가격업소 원주 ${items.length}곳 → src/data/good-price.json`);
const byCat = {};
for (const i of items) byCat[i.category] = (byCat[i.category] ?? 0) + 1;
console.log(byCat);
