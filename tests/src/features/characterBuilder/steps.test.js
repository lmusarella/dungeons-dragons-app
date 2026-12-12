import { describe, expect, it } from 'vitest';
import { STEPS } from '../../../../src/app/features/characterBuilder/characterBuilder.constants.js';
import { createBuilderStepViews } from '../../../../src/app/features/characterBuilder/characterBuilder.view.js';

describe('character builder steps', () => {
  it('has a renderer for every declared step', () => {
    const renderers = createBuilderStepViews({ options: {}, features: {}, spells: {}, featOptions: { rows: [] }, equipment: { items: [], sources: [], selection: {} } }, () => ({}));
    STEPS.forEach((step) => expect(typeof renderers[step.key], step.key).toBe('function'));
  });

  it('describes every step with a title and a one-line description', () => {
    STEPS.forEach((step) => {
      expect(step.title, step.key).toBeTruthy();
      expect(step.description, step.key).toBeTruthy();
    });
  });
});
