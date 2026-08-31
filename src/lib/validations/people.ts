import { z } from "zod";

export const inviteSchema = z.object({
  email: z.email("Enter a valid email"),
});

export type InviteInput = z.infer<typeof inviteSchema>;
