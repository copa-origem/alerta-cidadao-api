import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import * as admin from 'firebase-admin';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthGuard implements CanActivate {
    constructor(private prisma: PrismaService) {}

    async canActivate(context: ExecutionContext): Promise<boolean>{
        const request = context.switchToHttp().getRequest();

        const [type, token] = request.headers.authorization?.split(' ') ?? [];

        if (type !== 'Bearer' || !token) {
            throw new UnauthorizedException('Token not given');
        }

        const decodedToken = await this.verifyToken(token);

        if (!decodedToken.emailVerified) {
            throw new ForbiddenException('Email not verified');
        }

        request['user'] = await this.prisma.user.upsert({
            where: { id: decodedToken.uid },
            update: {
                email: decodedToken.email,
                name: decodedToken.name,
            },
            create: {
                id: decodedToken.uid,
                email: decodedToken.email,
                name: decodedToken.name,
            },
        });

        return true;
    }

    private async verifyToken(token: string) {
        try {
            const { uid, email, name, email_verified } = await admin.auth().verifyIdToken(token);

            if (!email) {
                throw new Error('email not found');
            }

            return { uid, email, name: name as string | undefined, emailVerified: email_verified === true };
        } catch {
            throw new UnauthorizedException('invalid token or expired');
        }
    }
}
