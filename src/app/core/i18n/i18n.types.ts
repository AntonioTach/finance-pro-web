export type Lang = 'es' | 'en';

/** One domain's strings, per language. Keys are namespaced (`habits.*`, `budgets.*`…). */
export type Dictionary = Record<Lang, Record<string, string>>;

/** Merges domain dictionaries; a duplicated key is a bug, so it fails loudly in dev. */
export function mergeDictionaries(...dicts: Dictionary[]): Dictionary {
  const merged: Dictionary = { en: {}, es: {} };
  for (const dict of dicts) {
    for (const lang of ['en', 'es'] as Lang[]) {
      for (const [key, value] of Object.entries(dict[lang])) {
        if (key in merged[lang]) console.error(`[i18n] duplicated key "${key}" (${lang})`);
        merged[lang][key] = value;
      }
    }
  }
  return merged;
}
