/* ============================================
   Dock — which focused fields mean "the on-screen keyboard is up"
   ============================================ */

import { isPageTextField } from '../Dock/Dock';

const mount = (html) => {
  document.body.innerHTML = html;
  return (selector) => document.querySelector(selector);
};

afterEach(() => {
  document.body.innerHTML = '';
});

describe('isPageTextField', () => {
  test('a text field on the page counts', () => {
    const $ = mount('<main><input id="a" type="text"><input id="b" type="tel"><textarea id="c"></textarea></main>');
    expect(isPageTextField($('#a'))).toBe(true);
    expect(isPageTextField($('#b'))).toBe(true);
    expect(isPageTextField($('#c'))).toBe(true);
  });

  test('controls that raise no keyboard do not', () => {
    const $ = mount('<main><button id="a">Go</button><select id="b"></select><input id="c" type="checkbox"></main>');
    expect(isPageTextField($('#a'))).toBe(false);
    expect(isPageTextField($('#b'))).toBe(false);
    expect(isPageTextField($('#c'))).toBe(false);
    expect(isPageTextField(null)).toBe(false);
  });

  test('a field inside a floating layer (the lead sheet) does not: the dock is already out for it', () => {
    const $ = mount('<div data-shell-float=""><div role="dialog"><input id="a" type="text"><textarea id="b"></textarea></div></div>');
    expect(isPageTextField($('#a'))).toBe(false);
    expect(isPageTextField($('#b'))).toBe(false);
  });
});
