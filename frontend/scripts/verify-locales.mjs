import assert from 'node:assert/strict';
import { TRANSLATIONS, translate } from '../src/services/translations.js';
import { SUPPORTED_LANGUAGES, getLanguage, isSupportedLanguage } from '../src/services/languages.js';

const locales = ['en-IN', 'kn-IN', 'hi-IN'];
const baseKeys = Object.keys(TRANSLATIONS['en-IN']).sort();
for (const locale of locales) {
  assert.ok(TRANSLATIONS[locale], `Missing dictionary: ${locale}`);
  assert.deepEqual(Object.keys(TRANSLATIONS[locale]).sort(), baseKeys, `Translation keys differ for ${locale}`);
  assert.ok(translate(locale, 'nav.dashboard'), `Dashboard label missing for ${locale}`);
  assert.ok(translate(locale, 'cases.recommendedTitle'), `Cases label missing for ${locale}`);
  assert.ok(translate(locale, 'lawyers.clientReviews'), `Lawyers label missing for ${locale}`);
  assert.equal(getLanguage(locale).recognitionLocale, locale);
  assert.equal(getLanguage(locale).speechLocale, locale);
  assert.ok(isSupportedLanguage(locale));
}
assert.equal(translate('kn-IN', 'voice.readIn', { lang: 'ಕನ್ನಡ' }), 'ಕನ್ನಡ ನಲ್ಲಿ ಓದಿ ಕೇಳಿಸಿ');
assert.equal(translate('hi-IN', 'voice.speakIn', { lang: 'हिन्दी' }), 'हिन्दी में बोलें');
assert.equal(SUPPORTED_LANGUAGES.length, 3);
console.log(`Locale checks passed: ${locales.join(', ')} (${baseKeys.length} translation keys each).`);
