import { UnauthorizedException } from '@nestjs/common';
import { json, type NextFunction, type Request, type Response } from 'express';
import * as admin from 'firebase-admin';

const PHOTO_BODY_LIMIT = '15mb';

const parsePhotoBody = json({ limit: PHOTO_BODY_LIMIT });

/**
 * Only signed-in users may send a body above the default limit, and only when
 * creating a problem. Must run before the default body parser.
 */
export async function photoBodyParser(req: Request, res: Response, next: NextFunction) {
    if (req.method !== 'POST' || req.path !== '/') {
        return next();
    }

    const [type, token] = req.headers.authorization?.split(' ') ?? [];

    if (type !== 'Bearer' || !token) {
        return next(new UnauthorizedException('Token not given'));
    }

    try {
        await admin.auth().verifyIdToken(token);
    } catch {
        return next(new UnauthorizedException('invalid token or expired'));
    }

    parsePhotoBody(req, res, next);
}
