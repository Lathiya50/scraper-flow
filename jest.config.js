// Plain babel-jest instead of next/jest: next/jest loads .env, and tests must
// never see the real keys or database address.
module.exports = {
  testEnvironment: "node",
  roots: ["<rootDir>/__tests__"],
  testMatch: ["**/*.test.ts"],
  setupFiles: ["<rootDir>/__tests__/helpers/env.ts"],
  transform: {
    "\\.[jt]sx?$": ["babel-jest", { presets: ["next/babel"] }],
  },
  moduleNameMapper: {
    "^server-only$": "next/dist/compiled/server-only/empty",
    "^@/(.*)$": "<rootDir>/$1",
  },
  clearMocks: true,
  silent: true,
};
