process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??=
  'postgresql://test:test@localhost:5432/ecommerce_test?schema=public';
process.env.REDIS_URL ??= 'redis://localhost:6379';

process.env.SESSION_SECRET ??= 'test-session-secret-1234567890';
process.env.ACCESS_TOKEN_SECRET ??=
  'test-access-token-secret-1234567890';
process.env.REFRESH_TOKEN_SECRET ??=
  'test-refresh-token-secret-1234567890';
process.env.SECRET_API_KEY ??= 'test-secret-api-key-1234567890-abcdef';

process.env.ADMIN_NAME ??= 'Test Admin';
process.env.ADMIN_EMAIL ??= 'admin@example.com';
process.env.ADMIN_PASSWORD ??= 'Password123!';
process.env.ADMIN_PHONE_NUMBER ??= '0900000000';

process.env.GOOGLE_CLIENT_ID ??= 'google-client-id-test';
process.env.GOOGLE_CLIENT_SECRET ??= 'google-client-secret-test';
process.env.GOOGLE_REDIRECT_URI ??= 'http://localhost:3000/api/auth/google/callback';
process.env.GOOGLE_CLIENT_REDIRECT_URI ??= 'http://localhost:3000/auth/google/callback';
