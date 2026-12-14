import { z } from "zod"

const emailSchema = z
  .string()
  .email("Enter a valid email address.")
  .refine((value) => new TextEncoder().encode(value).length <= 254, {
    message: "Email must be 254 bytes or fewer.",
  })

const loginPasswordSchema = z
  .string()
  .refine((value) => [...value].length >= 1 && [...value].length <= 128, {
    message: "Password must be between 1 and 128 characters.",
  })

const newPasswordSchema = z
  .string()
  .refine((value) => [...value].length >= 12 && [...value].length <= 128, {
    message: "Password must be between 12 and 128 characters.",
  })

const nameSchema = z
  .string()
  .trim()
  .refine((value) => [...value].length >= 1 && [...value].length <= 100, {
    message: "Name must be between 1 and 100 characters.",
  })
  .refine((value) => ![...value].some((character) => /\p{Cc}/u.test(character)), {
    message: "Name must not contain control characters.",
  })

export const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
})

export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, { message: "Confirm your password" }),
    ageConfirmed: z
      .boolean()
      .refine((value) => value, { message: "You must confirm you are at least 18 years old" }),
    termsAccepted: z
      .boolean()
      .refine((value) => value, {
        message: "You must accept the Terms of Service and Privacy Policy",
      }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })

export const profileSchema = z.object({
  name: nameSchema,
  email: emailSchema,
})

export const passwordResetRequestSchema = z.object({
  email: emailSchema,
})

export const adminUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  role: z.enum(["member", "admin"]),
})

export const changePasswordSchema = z
  .object({
    currentPassword: loginPasswordSchema,
    newPassword: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })

export const resetPasswordSchema = z
  .object({
    token: z.string().regex(/^[0-9a-fA-F]{32}$/, "Enter a valid 32-character token."),
    newPassword: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  })

export type LoginFormValues = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>
export type ProfileFormValues = z.infer<typeof profileSchema>
export type PasswordResetRequestValues = z.infer<typeof passwordResetRequestSchema>
export type AdminUserFormValues = z.infer<typeof adminUserSchema>
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>
