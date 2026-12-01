// src/shared/platform/services/encryption.service.ts

import { Injectable } from '@nestjs/common';
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from 'crypto';
import { envConfig } from '../config';

/**
 * AES-256-GCM encryption service for sensitive data at rest.
 *
 * Uses a key derived from the application secret via scrypt (OWASP-recommended KDF).
 * Each encryption operation generates a unique IV and authentication tag,
 * ensuring semantic security even for identical plaintexts.
 *
 * **Use cases**: payment tokens, PII fields, API keys stored in DB.
 *
 * Thread-safe: stateless per-operation (no shared mutable state).
 */
@Injectable()
export class EncryptionService {
  private static readonly ALGORITHM = 'aes-256-gcm' as const;
  private static readonly IV_LENGTH = 16;
  private static readonly KEY_LENGTH = 32;
  private static readonly ENCODING = 'base64' as const;
  private static readonly SEPARATOR = ':';

  private readonly key: Buffer;

  constructor() {
    this.key = scryptSync(
      envConfig.SESSION_SECRET,
      'ecommerce-encryption-salt',
      EncryptionService.KEY_LENGTH,
    );
  }

  /**
   * Encrypt a plaintext string.
   *
   * @returns Encoded string in format `iv:authTag:ciphertext` (all base64)
   */
  encrypt(plaintext: string): string {
    const iv = randomBytes(EncryptionService.IV_LENGTH);
    const cipher = createCipheriv(EncryptionService.ALGORITHM, this.key, iv);

    let encrypted = cipher.update(
      plaintext,
      'utf8',
      EncryptionService.ENCODING,
    );
    encrypted += cipher.final(EncryptionService.ENCODING);

    const authTag = cipher.getAuthTag();

    return [
      iv.toString(EncryptionService.ENCODING),
      authTag.toString(EncryptionService.ENCODING),
      encrypted,
    ].join(EncryptionService.SEPARATOR);
  }

  /**
   * Decrypt a string produced by {@link encrypt}.
   *
   * @returns Decrypted plaintext, or `null` if data is tampered / wrong key
   */
  decrypt(encryptedData: string): string | null {
    try {
      const parts = encryptedData.split(EncryptionService.SEPARATOR);
      if (parts.length !== 3) return null;

      const [ivB64, authTagB64, ciphertext] = parts;

      const iv = Buffer.from(ivB64, EncryptionService.ENCODING);
      const authTag = Buffer.from(authTagB64, EncryptionService.ENCODING);

      const decipher = createDecipheriv(
        EncryptionService.ALGORITHM,
        this.key,
        iv,
      );
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(
        ciphertext,
        EncryptionService.ENCODING,
        'utf8',
      );
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch {
      return null;
    }
  }

  /**
   * Encrypt an object (serialized as JSON).
   */
  encryptObject<T>(obj: T): string {
    return this.encrypt(JSON.stringify(obj));
  }

  /**
   * Decrypt an encrypted object. Returns `null` if decryption or JSON parsing fails.
   */
  decryptObject<T>(encryptedData: string): T | null {
    const json = this.decrypt(encryptedData);
    if (!json) return null;

    try {
      return JSON.parse(json) as T;
    } catch {
      return null;
    }
  }

  /**
   * Generate a cryptographically secure random token.
   *
   * @param length - Token length in bytes (output is hex, so 2× chars)
   */
  generateToken(length = 32): string {
    return randomBytes(length).toString('hex');
  }
}
