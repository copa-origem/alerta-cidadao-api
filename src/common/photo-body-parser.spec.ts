import { Body, Controller, INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as admin from 'firebase-admin';
import request = require('supertest');
import { photoBodyParser } from './photo-body-parser';

jest.mock('firebase-admin', () => ({
    auth: jest.fn().mockReturnValue({ verifyIdToken: jest.fn() }),
}));

@Controller()
class SizeController {
    @Post(['problems', 'votes'])
    size(@Body() body: { photo: string }) {
        return { size: body.photo.length };
    }
}

describe('photoBodyParser', () => {
    let app: INestApplication;
    const photo = 'a'.repeat(1024 * 1024);

    beforeAll(async () => {
        const module = await Test.createTestingModule({ controllers: [SizeController] }).compile();
        app = module.createNestApplication();
        app.enableCors();
        app.use('/problems', photoBodyParser);
        await app.init();
    });

    beforeEach(() => {
        (admin.auth().verifyIdToken as jest.Mock).mockReset().mockResolvedValue({ uid: 'user-1' });
    });

    afterAll(() => app.close());

    it('should accept a photo from a signed-in user', async () => {
        await request(app.getHttpServer())
            .post('/problems')
            .set('Authorization', 'Bearer valid')
            .send({ photo })
            .expect(201, { size: photo.length });
    });

    it('should reject a body above 15 MB', async () => {
        await request(app.getHttpServer())
            .post('/problems')
            .set('Authorization', 'Bearer valid')
            .send({ photo: 'a'.repeat(15 * 1024 * 1024) })
            .expect(413);
    });

    it('should reject a missing token, with CORS headers', async () => {
        const response = await request(app.getHttpServer()).post('/problems').send({ photo: 'a' }).expect(401);

        expect(response.headers['access-control-allow-origin']).toBe('*');
        expect(response.body.message).toBe('Token not given');
    });

    it('should reject an invalid token', async () => {
        (admin.auth().verifyIdToken as jest.Mock).mockRejectedValue(new Error('invalid'));

        await request(app.getHttpServer())
            .post('/problems')
            .set('Authorization', 'Bearer invalid')
            .send({ photo: 'a' })
            .expect(401);
    });

    it('should keep the default limit on other routes', async () => {
        await request(app.getHttpServer())
            .post('/votes')
            .set('Authorization', 'Bearer valid')
            .send({ photo })
            .expect(413);
    });
});
