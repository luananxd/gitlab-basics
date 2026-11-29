// @vitest-environment jsdom
import { mount } from '@vue/test-utils';
import { afterEach, assert, describe, expect, it, onTestFinished, vi } from 'vitest';
import { nextTick } from 'vue';

import BaseScrollList from '@components/shared/BaseScrollList.vue';

import { i18n } from '@/hooks/useLanguage';

const leftIndicator = 'base-scroll-list--left';
const rightIndicator = 'base-scroll-list--right';

function mountList(dir = 'ltr') {
  const viewportRect = new DOMRect(0, 0, 100, 20);
  let contentRect = viewportRect;
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    return this.classList.contains('base-scroll-list__content') ? contentRect : viewportRect;
  });
  const list = mount(BaseScrollList, {
    props: { label: 'Hourly forecast' },
    attrs: { dir },
    global: { plugins: [i18n] },
  });

  function setContentEdges(left: number, right: number) {
    contentRect = new DOMRect(left, 0, right - left, 20);
  }

  return { list, viewport: list.get('[role="region"]'), setContentEdges };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('BaseScrollList', () => {
  it.each(['ltr', 'rtl'])('shows overflow on the physical edges beyond one pixel when scrolling in %s', async (dir) => {
    const { list, viewport, setContentEdges } = mountList(dir);
    onTestFinished(() => {
      list.unmount();
    });

    async function expectScrollEdges(left: number, right: number, showLeft: boolean, showRight: boolean) {
      setContentEdges(left, right);
      await viewport.trigger('scroll');
      expect(list.classes(leftIndicator)).toBe(showLeft);
      expect(list.classes(rightIndicator)).toBe(showRight);
    }

    await expectScrollEdges(-1, 101, false, false);
    await expectScrollEdges(-2, 100, true, false);
    await expectScrollEdges(0, 102, false, true);
    await expectScrollEdges(-2, 102, true, true);
  });

  it('updates overflow when the observed viewport or content resizes and removes both subscriptions on unmount', async () => {
    let notifyResize!: () => void;
    const observe = vi.fn();
    const disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = observe;
        disconnect = disconnect;
        constructor(callback: () => void) {
          notifyResize = callback;
        }
      },
    );
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    const { list, viewport, setContentEdges } = mountList();
    const resizeListener = added.mock.calls.find(([event]) => event === 'resize')?.[1];

    try {
      assert.isDefined(resizeListener);
      expect(observe).toHaveBeenCalledWith(viewport.element);
      expect(observe).toHaveBeenCalledWith(list.get('.base-scroll-list__content').element);
      expect(list.classes(rightIndicator)).toBe(false);

      setContentEdges(0, 110);
      notifyResize();
      await nextTick();
      expect(list.classes(rightIndicator)).toBe(true);
    } finally {
      list.unmount();
    }

    expect(disconnect).toHaveBeenCalledOnce();
    expect(removed).toHaveBeenCalledWith('resize', resizeListener);
  });

  it('shows and clears right overflow on window resize when ResizeObserver is unavailable', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    const { list, setContentEdges } = mountList();
    onTestFinished(() => {
      list.unmount();
    });
    expect(list.classes(rightIndicator)).toBe(false);

    setContentEdges(0, 120);
    window.dispatchEvent(new Event('resize'));
    await nextTick();
    expect(list.classes(rightIndicator)).toBe(true);

    setContentEdges(0, 100);
    window.dispatchEvent(new Event('resize'));
    await nextTick();
    expect(list.classes(rightIndicator)).toBe(false);
  });
});
