/** Finds a type alias declared in the same component, following lexical scopes. */
function hasLocalTypeAlias(sourceCode, node, name) {
  let scope = sourceCode.getScope(node);

  while (scope) {
    const variable = scope.set.get(name);
    if (variable) return variable.defs.some((definition) => definition.node.type === 'TSTypeAliasDeclaration');
    scope = scope.upper;
  }

  return false;
}

/** @type {import('eslint').ESLint.Plugin} */
const projectRules = {
  rules: {
    'local-component-types': {
      meta: {
        type: 'suggestion',
        schema: [],
        messages: {
          localAlias:
            'Declare a separate local type alias for {{macro}}; imported domain types can be used in its fields.',
        },
      },
      create(context) {
        return {
          CallExpression(node) {
            if (node.callee.type !== 'Identifier') return;
            if (!['defineProps', 'defineEmits'].includes(node.callee.name)) return;

            const argument = node.typeArguments?.params[0];
            if (
              argument?.type === 'TSTypeReference' &&
              argument.typeName.type === 'Identifier' &&
              hasLocalTypeAlias(context.sourceCode, node, argument.typeName.name)
            )
              return;

            context.report({ node, messageId: 'localAlias', data: { macro: node.callee.name } });
          },
        };
      },
    },
    'require-disable-description': {
      meta: {
        type: 'suggestion',
        schema: [],
        messages: { description: 'Explain this ESLint exception after " -- ".' },
      },
      create(context) {
        return {
          Program() {
            for (const comment of context.sourceCode.getAllComments()) {
              if (!/^\s*eslint-disable(?:-next-line|-line)?(?:\s|$)/u.test(comment.value)) {
                continue;
              }
              if (/\s--\s+\S/u.test(comment.value)) {
                continue;
              }

              context.report({ loc: comment.loc, messageId: 'description' });
            }
          },
        };
      },
    },
  },
};

export default projectRules;
