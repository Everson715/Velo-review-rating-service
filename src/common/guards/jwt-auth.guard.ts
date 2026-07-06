import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid authorization header');
    }

    const token = authHeader.split(' ')[1];

    try {
      // In a real scenario, this would use @nestjs/jwt or verify with the auth service's public key.
      // For this implementation, we will decode a mocked JWT structure.
      // Assuming token structure is a base64 encoded JSON string: `{"sub": "user_id", "role": "DRIVER"}`
      // OR since we are just mocking for the sake of the task, we simulate decoding:
      const decoded = Buffer.from(token, 'base64').toString('utf-8');
      const user = JSON.parse(decoded);

      if (!user || !user.sub) {
        throw new UnauthorizedException('Invalid token structure');
      }

      request.user = { id: user.sub, role: user.role };
      return true;
    } catch (e) {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
