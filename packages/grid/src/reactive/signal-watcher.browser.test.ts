import { LitElement } from 'lit';
import { property } from 'lit/decorators.js';
import { afterEach, beforeEach, expect, it } from 'vite-plus/test';
import { SignalWatcher, computed, signal } from './index.js';

const count = signal(0);
const isLarge = computed(() => count.get() > 10);

class Watching extends SignalWatcher(LitElement) {
  @property({ attribute: false })
  accessor label = '';

  draws = 0;

  override render() {
    this.draws += 1;
    return `${this.label}${isLarge.get()}`;
  }
}
customElements.define('test-watching', Watching);

let element: Watching;
const text = () => element.shadowRoot!.textContent;

beforeEach(async () => {
  count.set(0);
  element = new Watching();
  document.body.append(element);
  await element.updateComplete;
  element.draws = 0;
});
afterEach(() => element.remove());

it('does not draw again for a computed that comes to the same answer', async () => {
  count.set(1);
  await element.updateComplete;

  expect(element.draws).toBe(0);
  expect(element.isUpdatePending).toBe(false);
});

it('draws again once the answer is different, after any number that were not', async () => {
  for (const value of [1, 2, 3]) {
    count.set(value);
    await element.updateComplete;
  }
  count.set(11);
  expect(element.isUpdatePending).toBe(true);
  await element.updateComplete;
  expect([element.draws, text()]).toEqual([1, 'true']);

  count.set(0);
  await element.updateComplete;
  expect([element.draws, text()]).toEqual([2, 'false']);
});

it('draws for a property that changes along with a signal that does not matter', async () => {
  element.label = 'a ';
  count.set(1);
  await element.updateComplete;
  expect([element.draws, text()]).toEqual([1, 'a false']);

  count.set(2);
  element.label = 'b ';
  await element.updateComplete;
  expect([element.draws, text()]).toEqual([2, 'b false']);
});

it('draws when it is asked to', async () => {
  element.requestUpdate();
  await element.updateComplete;
  expect(element.draws).toBe(1);
});

it('has what changed while it was out of the page', async () => {
  element.remove();
  await new Promise((resolve) => setTimeout(resolve));
  count.set(11);

  document.body.append(element);
  await element.updateComplete;
  expect(text()).toBe('true');
});
