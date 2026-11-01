import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";

import { supabaseAuthCookieOptions } from "./cookie-options";

const keys = [
  "NEXT_PUBLIC_ROOT_DOMAIN",
  "NEXT_PUBLIC_APP_URL",
  "VERCEL",
] as const;

const original = new Map<string, string | undefined>();

for (const key of keys) {
  original.set(key, process.env[key]);
}

afterEach(() => {
  for (const key of keys) {
    const value = original.get(key);
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

describe("supabaseAuthCookieOptions", () => {
  it("keeps host-only cookies in path mode on http localhost", () => {
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    delete process.env.VERCEL;

    const options = supabaseAuthCookieOptions();
    assert.equal(options.domain, undefined);
    assert.equal(options.path, "/");
    assert.equal(options.sameSite, "lax");
    assert.equal(options.secure, false);
  });

  it("shares cookies on the apex when host routing is enabled", () => {
    process.env.NEXT_PUBLIC_ROOT_DOMAIN = "ilmofahm.example";
    process.env.NEXT_PUBLIC_APP_URL = "https://ilmofahm.example";
    delete process.env.VERCEL;

    const options = supabaseAuthCookieOptions();
    assert.equal(options.domain, ".ilmofahm.example");
    assert.equal(options.secure, true);
  });

  it("does not set a cookie domain for localhost host routing", () => {
    process.env.NEXT_PUBLIC_ROOT_DOMAIN = "localhost";
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    delete process.env.VERCEL;

    assert.equal(supabaseAuthCookieOptions().domain, undefined);
  });

  it("marks cookies secure on Vercel even without https APP_URL", () => {
    delete process.env.NEXT_PUBLIC_ROOT_DOMAIN;
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
    process.env.VERCEL = "1";

    assert.equal(supabaseAuthCookieOptions().secure, true);
  });
});
