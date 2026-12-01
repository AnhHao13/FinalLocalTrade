export const REDIS_KEYS = {
  /**
   * Track failed login attempts per email
   * TTL: LOCKOUT_DURATION_SECONDS
   */
  loginAttempts: (email: string) => `auth:login_attempts:${email}`,

  /**
   * Account lockout flag per email
   * TTL: LOCKOUT_DURATION_SECONDS
   */
  lockout: (email: string) => `auth:lockout:${email}`,

  /**
   * Track failed phone login attempts per phone number
   * TTL: LOCKOUT_DURATION_SECONDS
   */
  phoneLoginAttempts: (phone: string) => `auth:phone_attempts:${phone}`,

  /**
   * Phone login lockout flag
   * TTL: LOCKOUT_DURATION_SECONDS
   */
  phoneLockout: (phone: string) => `auth:phone_lockout:${phone}`,

  /**
   * Temporary 2FA secret during setup (before user confirms with TOTP code)
   * TTL: 10 minutes
   */
  twoFactorSetup: (userId: number) => `auth:2fa_setup:${userId}`,

  /**
   * Pending 2FA verification for social login (stores userId, deviceId, role)
   * TTL: 5 minutes
   */
  socialTwoFactorPending: (token: string) => `auth:social_2fa:${token}`,

  /**
   * Rate limiting counter per endpoint+identifier
   * TTL: Varies by rate limit configuration
   */
  rateLimit: (endpoint: string, identifier: string) =>
    `ratelimit:${endpoint}:${identifier}`,

  /**
   * Pending phone number change with OTP
   * TTL: OTP_EXPIRY (5 minutes)
   */
  profilePhoneChange: (userId: number) => `profile:verify_phone:${userId}`,

  /**
   * Pending email change with OTP
   * TTL: OTP_EXPIRY (5 minutes)
   */
  profileEmailChange: (userId: number) => `profile:verify_email:${userId}`,
} as const;

/** Cache key factories for Cache-Aside pattern */
export const CACHE_KEYS = {
  permission: {
    PREFIX: 'cache:permission:',
    byId: (id: number) => `cache:permission:${id}`,
    list: (page: number, size: number, hash: string) =>
      `cache:permission:list:${page}:${size}:${hash}`,
  },
  language: {
    PREFIX: 'cache:language:',
    byId: (id: string) => `cache:language:${id}`,
    all: () => 'cache:language:all',
  },
  role: {
    PREFIX: 'cache:role:',
    clientRoleId: () => 'cache:role:client_id',
    byId: (id: number) => `cache:role:${id}`,
    permissions: (roleId: number) => `cache:role:permissions:${roleId}`,
  },
  product: {
    PREFIX: 'cache:product:',
    byId: (id: number) => `cache:product:${id}`,
    list: (page: number, size: number, hash: string) =>
      `cache:product:list:${page}:${size}:${hash}`,
    byBrand: (brandId: number) => `cache:product:brand:${brandId}`,
    byCategory: (categoryId: number) => `cache:product:category:${categoryId}`,
  },
  category: {
    PREFIX: 'cache:category:',
    byId: (id: number) => `cache:category:${id}`,
    tree: () => 'cache:category:tree',
    list: (page: number, size: number, hash: string) =>
      `cache:category:list:${page}:${size}:${hash}`,
  },
  brand: {
    PREFIX: 'cache:brand:',
    byId: (id: number) => `cache:brand:${id}`,
    all: () => 'cache:brand:all',
    list: (page: number, size: number, hash: string) =>
      `cache:brand:list:${page}:${size}:${hash}`,
  },
  sku: {
    PREFIX: 'cache:sku:',
    byId: (id: number) => `cache:sku:${id}`,
    byProduct: (productId: number) => `cache:sku:product:${productId}`,
  },
  cart: {
    PREFIX: 'cache:cart:',
    byUser: (userId: number) => `cache:cart:user:${userId}`,
  },
  order: {
    PREFIX: 'cache:order:',
    byId: (id: number) => `cache:order:${id}`,
    byUser: (userId: number, page: number, size: number) =>
      `cache:order:user:${userId}:${page}:${size}`,
    byShop: (shopId: number, page: number, size: number) =>
      `cache:order:shop:${shopId}:${page}:${size}`,
  },
  review: {
    PREFIX: 'cache:review:',
    byProduct: (productId: number, page: number, size: number) =>
      `cache:review:product:${productId}:${page}:${size}`,
    avgRating: (productId: number) => `cache:review:avg_rating:${productId}`,
  },
  user: {
    PREFIX: 'cache:user:',
    byId: (id: number) => `cache:user:${id}`,
    profile: (id: number) => `cache:user:profile:${id}`,
  },
  userAddress: {
    PREFIX: 'cache:user_address:',
    byUser: (userId: number) => `cache:user_address:user:${userId}`,
    byId: (userId: number, addressId: number) =>
      `cache:user_address:user:${userId}:${addressId}`,
  },
  media: {
    PREFIX: 'cache:media:',
    byId: (id: number) => `cache:media:${id}`,
  },
  shop: {
    PREFIX: 'cache:shop:',
    byId: (id: number) => `cache:shop:${id}`,
    byUserId: (userId: number) => `cache:shop:user:${userId}`,
  },
  ghnAddress: {
    PREFIX: 'cache:ghn_address:',
    provinces: () => 'cache:ghn_address:provinces',
    districts: (provinceId: number) =>
      `cache:ghn_address:districts:${provinceId}`,
    wards: (districtId: number) => `cache:ghn_address:wards:${districtId}`,
  },
  goong: {
    PREFIX: 'cache:goong:',
    autocomplete: (query: string, location?: string, limit?: number) =>
      `cache:goong:autocomplete:${query.toLowerCase().trim()}:${location ?? ''}:${limit ?? ''}`,
    placeDetail: (placeId: string) => `cache:goong:place_detail:${placeId}`,
  },
} as const;

/** Default cache TTLs in seconds */
export const CACHE_TTL = {
  SHORT: 60, // 1 minute
  MEDIUM: 300, // 5 minutes
  LONG: 3600, // 1 hour
  EXTRA_LONG: 86400, // 24 hours
} as const;
