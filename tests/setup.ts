try {
  process.loadEnvFile(".env");
} catch {
  // .env not found — environment variables should be set externally
}
