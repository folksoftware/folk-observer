import { registerHooks } from "node:module";

const SRC = new URL("../src/", import.meta.url).href;

// Lets node load src/ modules (`node --test`, scripts), which import each other
// without extensions or by `@/`.
registerHooks({
  resolve: (specifier, context, nextResolve) => {
    const path = specifier.replace(/^@\//, SRC);
    const ours = path !== specifier || /^\.\.?\//.test(path);

    return nextResolve(ours && !/\.\w+$/.test(path) ? `${path}.ts` : path, context);
  },
});
