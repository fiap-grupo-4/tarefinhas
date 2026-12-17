import path from 'node:path';

const sharedModules = new Set(['shared']);

function moduleOf(relativePath) {
  const segments = relativePath.split(/[\\/]/);
  return segments.length > 1 ? segments[0] : undefined;
}

function srcRelative(filename) {
  const normalized = filename.split(path.sep).join('/');
  const index = normalized.lastIndexOf('/src/');
  if (index >= 0)
    return { root: normalized.slice(0, index + 5), relative: normalized.slice(index + 5) };
  if (normalized.startsWith('src/')) return { root: 'src/', relative: normalized.slice(4) };
  return undefined;
}

const internalModuleBoundaries = {
  meta: {
    type: 'problem',
    docs: { description: 'Allow importing another business module only through its index file' },
    messages: {
      deepImport:
        "Import '{{target}}' only through its public index ('{{module}}'), not its internal files.",
    },
    schema: [],
  },
  create(context) {
    const location = srcRelative(context.filename);
    if (!location) return {};
    const currentModule = moduleOf(location.relative);
    const currentDirectory = path.posix.dirname(location.relative);

    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (typeof source !== 'string' || !source.startsWith('.')) return;
        const target = path.posix.normalize(path.posix.join(currentDirectory, source));
        if (target.startsWith('..')) return;
        const targetSegments = target.split('/');
        const targetModule = targetSegments[0];
        if (!targetModule || targetModule === currentModule || sharedModules.has(targetModule))
          return;
        const isIndex =
          targetSegments.length === 1 ||
          (targetSegments.length === 2 && targetSegments[1] === 'index');
        if (!isIndex) {
          context.report({
            node: node.source,
            messageId: 'deepImport',
            data: { target: source, module: targetModule },
          });
        }
      },
    };
  },
};

export const internalModulesPlugin = {
  rules: { 'internal-module-boundaries': internalModuleBoundaries },
};
