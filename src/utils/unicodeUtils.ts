// Utility to convert plain ASCII / Polish Latin text to Unicode Bold
export function toUnicodeBold(text: string): string {
  const normal = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  const bold = '𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵';
  
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const index = normal.indexOf(char);
    if (index !== -1) {
      // Bold characters take 2 code units in JS UTF-16
      result += bold.substring(index * 2, index * 2 + 2);
    } else {
      result += char;
    }
  }
  return result;
}

// Utility to convert plain ASCII to Unicode Italic
export function toUnicodeItalic(text: string): string {
  const normal = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const italic = '𝐴𝐵𝐶𝐷𝐸𝐹𝐺𝐻𝐼𝐽𝐾𝐿𝑀𝑁𝑂𝑃𝑄𝑅𝑆𝑇𝑈𝑉𝑊𝑋𝑌𝑍𝑎𝑏𝑐𝑑𝑒𝑓𝑔ℎ𝑖𝑗𝑘𝑙𝑚𝑛𝑜𝑝𝑞𝑟𝑠𝑡𝑢𝑣𝑤𝑥𝑦𝑧';

  let result = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const index = normal.indexOf(char);
    if (index !== -1) {
      result += italic.substring(index * 2, index * 2 + 2);
    } else {
      result += char;
    }
  }
  return result;
}

// Count characters taking Unicode surrogate pairs into account
export function getRealCharCount(text: string): number {
  return Array.from(text).length;
}
