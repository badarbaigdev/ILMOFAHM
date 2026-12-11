/** @type {import('lint-staged').Config} */
export default {
  "*": (filenames) => {
    const webRoot = "apps/web/";
    const targets = filenames.filter(
      (file) =>
        file.startsWith(webRoot) &&
        /\.(js|mjs|cjs|ts|tsx|json|css|md|mdx)$/i.test(file),
    );
    if (targets.length === 0) {
      return [];
    }
    return [
      `prettier --write --config apps/web/.prettierrc.json --ignore-path apps/web/.prettierignore --ignore-unknown ${targets
        .map((f) => JSON.stringify(f))
        .join(" ")}`,
    ];
  },
};
