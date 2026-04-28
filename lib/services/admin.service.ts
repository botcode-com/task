import { createAdminClient } from "@/lib/auth-utils";

export const adminService = {
  async loginAdmin(email: string, password: string) {
    const supabase = createAdminClient();
    
    const { data: admin } = await supabase
      .from("system_admins")
      .select("id, email")
      .eq("email", email)
      .eq("password", password)
      .maybeSingle();

    if (!admin) {
      throw new Error("Invalid email or password");
    }

    return admin;
  },
};
