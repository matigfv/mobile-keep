// https://docs.expo.dev/develop/unit-testing/
/** @type {import('jest').Config} */
module.exports = {
  preset: "jest-expo",
  // Mirrors the "@/*" path aliases from tsconfig.json — Metro resolves these natively, but
  // Jest has its own resolver and needs to be told about them explicitly.
  moduleNameMapper: {
    "^@/assets/(.*)$": "<rootDir>/assets/$1",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  testPathIgnorePatterns: ["<rootDir>/node_modules/", "<rootDir>/android/", "<rootDir>/ios/"],
};
