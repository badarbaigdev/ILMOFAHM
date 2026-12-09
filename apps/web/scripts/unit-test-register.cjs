/**
 * Resolves @/ path aliases and stubs server-only when running transpiled tests.
 * Loaded via node --require before --test (see run-unit-tests.mjs).
 */
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");

const registerDir = __dirname;
const appRoot = path.join(registerDir, "..");
const outDir = process.env.ILM_UNIT_OUT_DIR;

if (!outDir) {
  throw new Error("ILM_UNIT_OUT_DIR must be set for unit-test-register.cjs");
}

const serverOnlyStub = path.join(registerDir, "test-stubs", "server-only.cjs");

function resolveAlias(request) {
  if (request === "server-only") {
    return serverOnlyStub;
  }

  if (!request.startsWith("@/")) {
    return null;
  }

  const subpath = request.slice(2).replace(/\\/g, "/");
  const base = path.join(outDir, subpath);
  const candidates = [
    `${base}.js`,
    path.join(base, "index.js"),
    base.endsWith(".js") ? base : null,
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
}

const originalResolveFilename = Module._resolveFilename;

Module._resolveFilename = function resolveFilename(
  request,
  parent,
  isMain,
  options,
) {
  const aliased = resolveAlias(request);
  if (aliased) {
    return aliased;
  }
  return originalResolveFilename.call(
    this,
    request,
    parent,
    isMain,
    options,
  );
};