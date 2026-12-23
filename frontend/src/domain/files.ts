import { z } from 'zod'

export const ENCRYPTED_FORMAT = 'ourkinks-encrypted'

export const encryptedFileSchema = z.looseObject({
  format: z.literal(ENCRYPTED_FORMAT),
  fileVersion: z.literal(1),
  id: z.string(),
  cryptoVersion: z.number().int(),
  revision: z.number().int(),
  ownerEnvelope: z.string(),
  shares: z.array(z.looseObject({ salt: z.string(), envelope: z.string() })),
  sections: z.record(z.string(), z.string()),
})
export type EncryptedFile = z.infer<typeof encryptedFileSchema>

export const isEncryptedFile = (value: unknown) =>
  (value as { format?: unknown } | null)?.format === ENCRYPTED_FORMAT
