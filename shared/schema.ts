import { z } from "zod";

export const SOURCES = ["Demo", "Image", "Video", "Camera", "Text", "Draw"] as const;
export type Source = (typeof SOURCES)[number];

export const SignUpInput = z.object({
  name: z.string().trim().min(2, "Tell us your name (2+ characters)").max(40),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Use at least 8 characters").max(100),
});
export const SignInInput = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password").max(100),
});
export const ProfileInput = z.object({ name: z.string().trim().min(2, "Name is too short").max(40) });

export type User = { id: string; name: string; email: string; createdAt: string };

export const CreationInput = z.object({
  title: z.string().trim().min(1, "Give your creation a name").max(80),
  text: z.string().min(1, "Nothing to save yet").max(300_000),
  ramp: z.string().max(40),
  color: z.string().max(20),
  source: z.enum(SOURCES),
  thumb: z.string().max(600_000).optional(),
});
export type CreationInput = z.infer<typeof CreationInput>;

export const CreationPatch = z.object({
  favorite: z.boolean().optional(),
  title: z.string().trim().min(1).max(80).optional(),
});
export type CreationPatch = z.infer<typeof CreationPatch>;

export type Creation = CreationInput & { id: string; userId: string; favorite: boolean; createdAt: string };
