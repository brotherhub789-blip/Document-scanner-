import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampQuadPoint,
  estimateFileSizeKB,
  formatPageNumber,
  getEditorFilterCss,
  toRoman,
} from './editorCanvas';

test('getEditorFilterCss computes preset + intensity + adjustments', () => {
  assert.equal(getEditorFilterCss('original', 100), 'none');
  const bw = getEditorFilterCss('bw', 100);
  assert.match(bw, /grayscale\(1\.00\)/);
  assert.match(bw, /contrast\(3\.20\)/);

  const adjusted = getEditorFilterCss('original', 100, {
    brightness: 20,
    contrast: 15,
    saturation: -10,
    exposure: 0,
  });
  assert.match(adjusted, /brightness\(1\.20\)/);
  assert.match(adjusted, /contrast\(1\.15\)/);
  assert.match(adjusted, /saturate\(0\.90\)/);
});

test('formatPageNumber supports numeric and roman styles', () => {
  assert.equal(
    formatPageNumber('Page {current_page} of {total_count}', 2, 5, 'numeric'),
    'Page 2 of 5'
  );
  assert.equal(
    formatPageNumber('Page {current_page} of {total_count}', 4, 10, 'roman_upper'),
    'Page IV of X'
  );
  assert.equal(toRoman(9), 'IX');
});

test('estimateFileSizeKB scales with quality slider and high compression toggle', () => {
  const low = estimateFileSizeKB(400, 10, false);
  const high = estimateFileSizeKB(400, 95, false);
  const highComp = estimateFileSizeKB(400, 50, true);
  const normalComp = estimateFileSizeKB(400, 50, false);
  assert.ok(high > low);
  assert.ok(highComp < normalComp);
});

test('clampQuadPoint restricts crop corners within valid normalized bounds', () => {
  assert.deepEqual(clampQuadPoint({ x: -0.5, y: 1.5 }), { x: 0.02, y: 0.98 });
  assert.deepEqual(clampQuadPoint({ x: 0.4, y: 0.6 }), { x: 0.4, y: 0.6 });
});
