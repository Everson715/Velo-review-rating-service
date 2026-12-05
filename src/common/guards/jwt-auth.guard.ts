import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import * as crypto from 'node:crypto';

interface JwkKey {
  kid?: string;
  kty: string;
  alg?: string;
  n: string;
  e: string;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  private readonly logger = new Logger(JwtAuthGuard.name);
  private jwksCache: { keys: JwkKey[]; fetchedAt: number } | null = null;
  private readonly cacheTtlMs = 5 * 60 * 1000;

  private get jwksUri(): string {
    return process.env.JWKS_URI || 'http://identity-driver:8000/api/v1/auth/certs';
  }

  private get expectedIssuer(): string {
    return process.env.JWT_ISSUER || 'velo-identity';
  }

  private get expectedAudience(): string {
    return process.env.JWT_AUDIENCE || 'velo-ecosystem';
  }

  private async getJwks(forceRefresh = false): Promise<JwkKey[]> {
    const now = Date.now();
    if (!forceRefresh && this.jwksCache && now - this.jwksCache.fetchedAt < this.cacheTtlMs) {
      return this.jwksCache.keys;
    }

    const res = await fetch(this.jwksUri);
    if (!res.ok) {
      throw new Error(`JWKS fetch failed with status ${res.status}`);
    }
    const data = (await res.json()) as { keys?: JwkKey[] };
    if (!Array.isArray(data.keys) || data.keys.length === 0) {
      throw new Error('JWKS endpoint returned no keys');
    }

    this.jwksCache = { keys: data.keys, fetchedAt: now };
    return data.keys;
  }

  private decodeBase64Url(segment: string): Buffer {
    const padded = segment + '='.repeat((4 - (segment.length % 4)) % 4);
    return Buffer.from(padded.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid authorization header');
    }

    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('Malformed JWT token');
    }

    try {
      const header = JSON.parse(this.decodeBase64Url(parts[0]).toString('utf8'));
      const payload = JSON.parse(this.decodeBase64Url(parts[1]).toString('utf8'));
      const signature = this.decodeBase64Url(parts[2]);

      if (header.alg !== 'RS256') {
        throw new UnauthorizedException('Unsupported JWT algorithm');
      }

      let keys = await this.getJwks(false);
      let jwk = header.kid ? keys.find((k) => k.kid === header.kid) : keys[0];
      if (!jwk) {
        keys = await this.getJwks(true);
        jwk = header.kid ? keys.find((k) => k.kid === header.kid) : keys[0];
      }
      if (!jwk) {
        throw new UnauthorizedException('Signing key not found in JWKS');
      }

      const publicKey = crypto.createPublicKey({ key: jwk as unknown as crypto.JsonWebKey, format: 'jwk' });
      const signingInput = Buffer.from(`${parts[0]}.${parts[1]}`, 'utf8');
      const isValid = crypto.verify('RSA-SHA256', signingInput, publicKey, signature);

      if (!isValid) {
        throw new UnauthorizedException('Invalid JWT signature');
      }

      const nowSec = Math.floor(Date.now() / 1000);
      if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
        throw new UnauthorizedException('JWT token has expired');
      }

      if (payload.iss !== this.expectedIssuer) {
        throw new UnauthorizedException('Invalid token issuer');
      }

      const aud = payload.aud;
      const audValid = Array.isArray(aud)
        ? aud.includes(this.expectedAudience)
        : aud === this.expectedAudience;
      if (!audValid) {
        throw new UnauthorizedException('Invalid token audience');
      }

      if (!payload.sub) {
        throw new UnauthorizedException('Missing subject claim');
      }

      const roles: string[] = Array.isArray(payload.roles)
        ? payload.roles.map((r: string) => String(r).toLowerCase())
        : payload.role
          ? [String(payload.role).toLowerCase()]
          : [];

      request.user = {
        id: String(payload.sub),
        email: payload.email,
        role: roles[0] ?? null,
        roles,
      };
      return true;
    } catch (err: any) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      this.logger.warn(`JWT validation error: ${err?.message || 'unknown'}`);
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
