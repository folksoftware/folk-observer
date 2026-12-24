import { registerHooks } from "node:module";

// Lets `node --test` load src/ modules, which import each other without extensions.
registerHooks({
  resolve: (specifier, context, nextResolve) =>
    nextResolve(
      /^\.\.?\//.test(specifier) && !/\.\w+$/.test(specifier) ? `${specifier}.ts` : specifier,
      context,
    ),
});
