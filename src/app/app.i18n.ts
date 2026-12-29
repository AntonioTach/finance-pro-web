import { mergeDictionaries } from '@core/i18n/i18n.types';
import { PLATFORM_I18N } from '@core/i18n/platform.i18n';
import { FINANCE_I18N } from '@finance/finance.i18n';
import { LIFE_I18N } from '@life/life.i18n';

/** Composition root for translations: one dictionary per domain (ES + EN). */
export const TRANSLATIONS = mergeDictionaries(PLATFORM_I18N, FINANCE_I18N, LIFE_I18N);
