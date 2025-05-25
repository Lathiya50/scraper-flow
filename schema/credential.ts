import { z } from "zod";

// Credential types enum
export const CredentialType = {
  SMTP_EMAIL: "smtp_email",
  DATABASE: "database",
  API_KEY: "api_key",
  CUSTOM: "custom",
} as const;

export type CredentialTypeValue =
  (typeof CredentialType)[keyof typeof CredentialType];

// SMTP Email credential schema - Gmail only for simplified setup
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

// Database credential schema
export const databaseCredentialSchema = z
  .object({
    type: z.enum(["postgresql", "mysql", "sqlite"], {
      required_error: "Database type is required",
    }),
    host: z.string().min(1, "Host is required").optional(),
    port: z.number().min(1).max(65535).optional(),
    database: z.string().min(1, "Database name is required").optional(),
    username: z.string().min(1, "Username is required").optional(),
    password: z.string().min(1, "Password is required").optional(),
    connectionString: z
      .string()
      .min(1, "Connection string is required")
      .optional(),
  })
  .refine(
    (data) => {
      // For SQLite, only connectionString is required
      if (data.type === "sqlite") {
        return data.connectionString;
      }
      // For PostgreSQL and MySQL, either connectionString OR individual fields are required
      return (
        data.connectionString ||
        (data.host && data.database && data.username && data.password)
      );
    },
    {
      message:
        "Either provide a connection string or all required individual fields",
    }
  );

// API Key credential schema
export const apiKeyCredentialSchema = z.object({
  apiKey: z.string().min(1, "API key is required"),
  apiSecret: z.string().optional(),
  baseUrl: z.string().url().optional(),
  headers: z.record(z.string()).optional(),
});

// Custom credential schema (for backwards compatibility)
export const customCredentialSchema = z.object({
  value: z.string().max(2000, "Value is too long"),
});

// Union schema for all credential types
export const credentialValueSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal(CredentialType.SMTP_EMAIL),
    data: smtpEmailCredentialSchema,
  }),
  z.object({
    type: z.literal(CredentialType.DATABASE),
    data: databaseCredentialSchema,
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

// Main credential creation schema
export const createCredentialSchema = z.object({
  name: z.string().min(1, "Name is required").max(30, "Name is too long"),
  description: z.string().max(200).optional(),
  credentialData: credentialValueSchema,
});

export type createCredentialSchemaType = z.infer<typeof createCredentialSchema>;
export type SmtpEmailCredentialType = z.infer<typeof smtpEmailCredentialSchema>;
export type DatabaseCredentialType = z.infer<typeof databaseCredentialSchema>;
export type ApiKeyCredentialType = z.infer<typeof apiKeyCredentialSchema>;
export type CustomCredentialType = z.infer<typeof customCredentialSchema>;
