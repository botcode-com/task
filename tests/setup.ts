if (typeof process.loadEnvFile !== "function") {
  throw new Error("Node.js >= 20.12.0 is required to run tests. Please upgrade Node.js.");
}

try {
  process.loadEnvFile(".env");
} catch {
  // .env not found — environment variables should be set externally
}
