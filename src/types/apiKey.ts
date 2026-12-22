export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  lastUsedAt: string | null;
  expiresAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatedApiKey extends ApiKey {
  key: string;
}

export interface CreateApiKeyPayload {
  name: string;
  expiresAt?: string;
}
