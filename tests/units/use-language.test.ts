// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getUserPreferredLanguage, useLanguage } from '@/hooks/useLanguage';

describe('getUserPreferredLanguage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('selects the first supported browser language regardless of case or region', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['it-IT', 'FR-ca', 'en-US']);

    expect(getUserPreferredLanguage()).toBe('fr');
  });

  it('uses German when the browser prefers it', () => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['de-DE', 'en-US']);

    expect(getUserPreferredLanguage()).toBe('de');
  });

  it.each([
    { condition: 'only unsupported languages', languages: ['it-IT'] },
    { condition: 'no language preferences', languages: [] },
  ])('falls back to English when the browser lists $condition', ({ languages }) => {
    vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages);

    expect(getUserPreferredLanguage()).toBe('en');
  });
});

describe('useLanguage', () => {
  afterEach(() => {
    useLanguage().locale.value = 'en';
    document.documentElement.removeAttribute('lang');
    document.documentElement.removeAttribute('dir');
  });

  it('switches the locale and document direction from Arabic to French and ignores an unsupported language in between', () => {
    const { locale, setLanguage } = useLanguage();
    const html = document.documentElement;
    setLanguage('en');

    setLanguage('ar');
    expect([locale.value, html.lang, html.dir]).toEqual(['ar', 'ar', 'rtl']);

    setLanguage('it');
    expect([locale.value, html.lang, html.dir]).toEqual(['ar', 'ar', 'rtl']);

    setLanguage('fr');
    expect([locale.value, html.lang, html.dir]).toEqual(['fr', 'fr', 'ltr']);
  });
});
