import { english } from './english';
import { hindi } from './hindi';
import { telugu } from './telugu';
import { tamil } from './tamil';
import { kannada } from './kannada';

export { english, hindi, telugu, tamil, kannada };
export { english as en, hindi as hi, telugu as te, tamil as ta, kannada as kn };

export const translations: Record<string, Record<string, string>> = {
  en: english,
  hi: hindi,
  te: telugu,
  ta: tamil,
  kn: kannada,
  english,
  hindi,
  telugu,
  tamil,
  kannada,
};

export default translations;
