export interface AdminLoginInput {
  email: string;
  password: string;
}

export function validateAdminLogin(data: unknown): AdminLoginInput {
  const input = data as Partial<AdminLoginInput>;

  if (!input.email || typeof input.email !== "string") {
    throw new Error("email is required and must be a string");
  }

  if (!input.password || typeof input.password !== "string") {
    throw new Error("password is required and must be a string");
  }

  return { email: input.email, password: input.password };
}
