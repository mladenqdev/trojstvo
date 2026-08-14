// Serbian Latin <-> Cyrillic transliteration.
// Digraphs (lj, nj, dž) must be handled before single letters.

const LAT_DIGRAPHS = [
  ['DŽ', 'Џ'], ['Dž', 'Џ'], ['dž', 'џ'],
  ['LJ', 'Љ'], ['Lj', 'Љ'], ['lj', 'љ'],
  ['NJ', 'Њ'], ['Nj', 'Њ'], ['nj', 'њ'],
]

const LAT_SINGLE = {
  A: 'А', B: 'Б', V: 'В', G: 'Г', D: 'Д', Đ: 'Ђ', E: 'Е', Ž: 'Ж', Z: 'З',
  I: 'И', J: 'Ј', K: 'К', L: 'Л', M: 'М', N: 'Н', O: 'О', P: 'П', R: 'Р',
  S: 'С', T: 'Т', Ć: 'Ћ', U: 'У', F: 'Ф', H: 'Х', C: 'Ц', Č: 'Ч', Š: 'Ш',
  a: 'а', b: 'б', v: 'в', g: 'г', d: 'д', đ: 'ђ', e: 'е', ž: 'ж', z: 'з',
  i: 'и', j: 'ј', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р',
  s: 'с', t: 'т', ć: 'ћ', u: 'у', f: 'ф', h: 'х', c: 'ц', č: 'ч', š: 'ш',
}

const CYR_TO_LAT = {
  Џ: 'Dž', џ: 'dž', Љ: 'Lj', љ: 'lj', Њ: 'Nj', њ: 'nj',
  А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Ђ: 'Đ', Е: 'E', Ж: 'Ž', З: 'Z',
  И: 'I', Ј: 'J', К: 'K', Л: 'L', М: 'M', Н: 'N', О: 'O', П: 'P', Р: 'R',
  С: 'S', Т: 'T', Ћ: 'Ć', У: 'U', Ф: 'F', Х: 'H', Ц: 'C', Ч: 'Č', Ш: 'Š',
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z',
  и: 'i', ј: 'j', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r',
  с: 's', т: 't', ћ: 'ć', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'č', ш: 'š',
}

export function latToCyr(text) {
  if (!text) return text
  let result = text
  for (const [lat, cyr] of LAT_DIGRAPHS) {
    result = result.split(lat).join(cyr)
  }
  return result.replace(/[A-Za-zĐđŽžĆćČčŠš]/g, (ch) => LAT_SINGLE[ch] || ch)
}

export function cyrToLat(text) {
  if (!text) return text
  return text
    .replace(/[Ѐ-ӿ]/g, (ch) => CYR_TO_LAT[ch] ?? ch)
    // In all-caps words the digraph is fully uppercase (ЊЕГОШ -> NJEGOŠ)
    .replace(/(Nj|Lj|Dž)(?=[A-ZĐŽĆČŠ])/g, (d) => d.toUpperCase())
}
