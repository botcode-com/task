import { createAdminClient } from "@/lib/auth-utils";
import bcrypt from "bcryptjs";

export const adminService = {
  async loginAdmin(email: string, password: string) {
    const supabase = createAdminClient();
    
    const { data: admin } = await supabase
      .from("system_admins")
      .select("id, email, password")
      .eq("email", email)
      .maybeSingle();

    if (!admin) {
      throw new Error("Invalid email or password");
    }

    // Compare plaintext password with hashed password
    const isPasswordValid = await bcrypt.compare(password, admin.password);

    if (!isPasswordValid) {
      throw new Error("Invalid email or password");
    }

    return { id: admin.id, email: admin.email };
  },
};
