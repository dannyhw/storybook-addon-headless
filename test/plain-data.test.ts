import { describe, expect, it } from 'vitest';

import { toPlainData } from '../src/client.ts';

describe('toPlainData', () => {
  it('makes story args safe for structuredClone', () => {
    const args: Record<string, unknown> = {
      text: 'hi',
      onPress: function onPress() {},
      nested: { list: [1, () => {}], when: new Date(0) },
      element: { $$typeof: Symbol.for('react.element'), _owner: {} },
    };
    args.self = args;

    const plain = toPlainData(args) as Record<string, any>;

    expect(plain).toEqual({
      text: 'hi',
      onPress: '[function onPress]',
      nested: { list: [1, '[function anonymous]'], when: '1970-01-01T00:00:00.000Z' },
      element: '[element]',
      self: '[...]',
    });
    expect(() => structuredClone(plain)).not.toThrow();
  });
});
