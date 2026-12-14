import assert from 'node:assert/strict';
import test from 'node:test';

import { CATEGORY, classifyPullRequest } from '../src/pull-request-policy.mjs';

function classifyDependabot(overrides = {}) {
  return classifyPullRequest({
    author: 'dependabot[bot]',
    changedFiles: ['package-lock.json'],
    translationPatterns: ['language/*.json'],
    dependabotCommitsTrusted: true,
    dependabotMetadata: {
      valid: true,
      updateType: 'version-update:semver-patch',
      previousVersion: '1.2.3',
      newVersion: '1.2.4',
      dependencies: ['example-package']
    },
    ...overrides
  });
}

test('auto-merges trusted stable Dependabot patch updates', () => {
  assert.equal(classifyDependabot().category, CATEGORY.DEPENDENCY_PATCH);
});

test('auto-merges trusted stable Dependabot minor updates', () => {
  const result = classifyDependabot({
    dependabotMetadata: {
      valid: true,
      updateType: 'version-update:semver-minor',
      previousVersion: '2.3.4',
      newVersion: '2.4.0',
      dependencies: ['example-package']
    }
  });

  assert.equal(result.category, CATEGORY.DEPENDENCY_PATCH);
  assert.match(result.reason, /patch or minor/);
});

test('requires review for Dependabot major updates', () => {
  const result = classifyDependabot({
    dependabotMetadata: {
      valid: true,
      updateType: 'version-update:semver-major',
      previousVersion: '2.3.4',
      newVersion: '3.0.0',
      dependencies: ['example-package']
    }
  });

  assert.equal(result.category, CATEGORY.DEPENDENCY_REVIEW);
});

test('requires review for pre-1.0 Dependabot minor updates', () => {
  const result = classifyDependabot({
    dependabotMetadata: {
      valid: true,
      updateType: 'version-update:semver-minor',
      previousVersion: '0.3.0',
      newVersion: '0.4.0',
      dependencies: ['example-package']
    }
  });

  assert.equal(result.category, CATEGORY.DEPENDENCY_REVIEW);
});

test('requires manual review when Dependabot commits are not trusted', () => {
  assert.equal(
    classifyDependabot({ dependabotCommitsTrusted: false }).category,
    CATEGORY.MANUAL
  );
});
