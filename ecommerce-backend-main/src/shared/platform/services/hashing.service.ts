import { Injectable } from '@nestjs/common';
import { hash, compare } from 'bcrypt';

const SALT_ROUNDS = 10;

@Injectable()
export class HashingService {
  hash(plainText: string): Promise<string> {
    return hash(plainText, SALT_ROUNDS);
  }

  compare(plainText: string, hashedValue: string): Promise<boolean> {
    return compare(plainText, hashedValue);
  }
}
