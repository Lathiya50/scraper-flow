import { z } from "zod";

export const CredentialType = {
  SMTP_EMAIL: "smtp_email",
  API_KEY: "api_key",
  CUSTOM: "custom",
} as const;

export type CredentialTypeValue =
  (typeof CredentialType)[keyof typeof CredentialType];

// Gmail only, to keep SMTP setup simple
export const smtpEmailCredentialSchema = z.object({
  email: z
    .string()
    .email("Please enter a valid email address")
    .refine((email) => {
      const domain = email.toLowerCase();
      return (
        domain.endsWith("@gmail.com") || domain.endsWith("@googlemail.com")
      );
    }, "Only Gmail addresses (@gmail.com or @googlemail.com) are supported for SMTP configuration"),
  password: z.string().min(1, "Gmail App Password is required"),
});

export const apiKeyCredentialSchema = z.object({
  apiKey: z.string().min(1, "API key is required"),
  apiSecret: z.string().optional(),
  baseUrl: z.string().url("Enter a full URL, e.g. https://api.example.com").optional().or(z.literal("")),
  headers: z.record(z.string()).optional(),
});

// Kept for backwards compatibility
export const customCredentialSchema = z.object({
  value: z.string().min(1, "Credential value is required").max(2000, "Value is too long"),
});

export const credentialValueSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal(CredentialType.SMTP_EMAIL),
    data: smtpEmailCredentialSchema,
  }),
  z.object({
    type: z.literal(CredentialType.API_KEY),
    data: apiKeyCredentialSchema,
  }),
  z.object({
    type: z.literal(CredentialType.CUSTOM),
    data: customCredentialSchema,
  }),
]);

export const createCredentialSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(30, "Name is too long"),
  description: z.string().max(200, "Use 200 characters or fewer").optional(),
  credentialData: credentialValueSchema,
});

export type createCredentialSchemaType = z.infer<typeof createCredentialSchema>;
export type SmtpEmailCredentialType = z.infer<typeof smtpEmailCredentialSchema>;
export type ApiKeyCredentialType = z.infer<typeof apiKeyCredentialSchema>;
export type CustomCredentialType = z.infer<typeof customCredentialSchema>;
