import { Test, TestingModule } from '@nestjs/testing';
import { ProblemsService } from './problems.service';
import { PrismaService } from '../prisma/prisma.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { mockDeep, DeepMockProxy } from 'jest-mock-extended';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';

describe('ProblemsService', () => {
    let service: ProblemsService;
    let prismaMock: DeepMockProxy<PrismaService>;
    let cloudinaryMock: DeepMockProxy<CloudinaryService>;

    beforeEach(async () => {
        prismaMock = mockDeep<PrismaService>();
        cloudinaryMock = mockDeep<CloudinaryService>();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ProblemsService,
                { provide: PrismaService, useValue: prismaMock},
                { provide: CloudinaryService, useValue: cloudinaryMock},
            ],
        }).compile();

        service = module.get<ProblemsService>(ProblemsService);
    });

    describe('create', () => {
        beforeEach(() => {
            prismaMock.issueType.findUnique.mockResolvedValue({ id: 'type-1' } as any);
        });

        it('must reject an unknown issue type before uploading the image', async () => {
            prismaMock.issueType.findUnique.mockResolvedValue(null);

            await expect(service.create('user-123', {
                description: 'Street hole',
                latitude: 10,
                longitude: 20,
                issueTypeId: 'missing',
                imageUrl: 'base64-data',
            })).rejects.toThrow(BadRequestException);
            expect(cloudinaryMock.uploadBase64).not.toHaveBeenCalled();
        });

        it('must create a problem with image', async () => {
            const userId = 'user-123';
            const dto = {
                description: 'Street hole',
                latitude: 10,
                longitude: 20,
                issueTypeId: 'type-1',
                imageUrl: 'base64-data',
            };

            cloudinaryMock.uploadBase64.mockResolvedValue('https://cloudinary.com/foto.jpg');
            prismaMock.problem.create.mockResolvedValue({
                id: 'prob-1',
                ...dto,
                imageUrl: 'https://cloudinary.com/foto.jpg',
                authorId: userId,
                createdAt: new Date(),
                updatedAt: new Date(),
                votesNotExistsCount: 0,
                issueType: {
                    id: 1,
                    title: 'Buraco',
                    categoryId: 2
                }
            } as any);

            await service.create(userId, dto);

            expect(cloudinaryMock.uploadBase64).toHaveBeenCalledWith('base64-data');
            expect(prismaMock.problem.create).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.objectContaining({ imageUrl: 'https://cloudinary.com/foto.jpg' })
            }));
        });

        it('must create a problem WITHOUT image', async () => {
            const userId = 'user-123';
            const dto = {
                description: 'No image here',
                latitude: 10,
                longitude: 20,
                issueTypeId: 'type-1',
                imageUrl: undefined,
            };

            prismaMock.problem.create.mockResolvedValue({ id: 'prob-1' } as any);

            await service.create(userId, dto);

            expect(cloudinaryMock.uploadBase64).not.toHaveBeenCalled();
            expect(prismaMock.problem.create).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.objectContaining({ imageUrl: ''})
            }));
        });
    });

    describe('findAll', () => {
        it('should return paginated problems', async () => {
            prismaMock.problem.findMany.mockResolvedValue([]);
            prismaMock.problem.count.mockResolvedValue(0);

            const result = await service.findAll(1, 10);

            expect(result).toHaveProperty('meta');
            expect(result.meta.page).toBe(1);
            expect(prismaMock.problem.findMany).toHaveBeenCalled();
        });
    });

    it.each([
        [0, 0, { skip: 0, take: 1 }],
        [-3, 5000, { skip: 0, take: 100 }],
        [3, 20, { skip: 40, take: 20 }],
    ])('findAll(%i, %i) should stay within the page limits', async (page, limit, expected) => {
        await service.findAll(page, limit);
        expect(prismaMock.problem.findMany).toHaveBeenCalledWith(expect.objectContaining(expected));
    });

    it('findAll should not expose the author', async () => {
        await service.findAll(1, 10);

        const query = prismaMock.problem.findMany.mock.calls[0][0];
        expect(query?.select).toMatchObject({ id: true, issueType: true });
        expect(query?.select).not.toHaveProperty('author');
        expect(query?.select).not.toHaveProperty('authorId');
    });

    describe('findAllForMap', () => {
        it('should return problems with status OPEN', async () => {
            prismaMock.problem.findMany.mockResolvedValue([]);
            await service.findAllForMap();
            expect(prismaMock.problem.findMany).toHaveBeenCalledWith(expect.objectContaining({
                where: { status: 'OPEN' }
            }));
        });
    });

    describe('findUserProblems', () => {
        it('should return problems for a specific user', async () => {
            const userId = 'user-1';
            prismaMock.problem.findMany.mockResolvedValue([]);
            await service.findUserProblems(userId);
            expect(prismaMock.problem.findMany).toHaveBeenCalledWith(expect.objectContaining({
                where: { authorId: userId }
            }));
        });
    });

    describe('remove', () => {
        it('should throw NotFound if problem does not exist', async () => {
            prismaMock.problem.findUnique.mockResolvedValue(null);
            await expect(service.remove('id', 'user')).rejects.toThrow(NotFoundException);
        });

        it('should throw Forbidden if user is not the author', async () => {
            prismaMock.problem.findUnique.mockResolvedValue({ authorId: 'other-user' } as any);
            await expect(service.remove('id', 'my-user')).rejects.toThrow(ForbiddenException);
        });

        it('should delete if all checks pass', async () => {
            prismaMock.problem.findUnique.mockResolvedValue({ id: '1', authorId: 'user-1' } as any);
            prismaMock.problem.delete.mockResolvedValue({ id: '1' } as any);

            await service.remove('1', 'user-1');
            expect(prismaMock.problem.delete).toHaveBeenCalled();
        });
    });

    describe('markAsSolved', () => {
        it('should throw NotFound if problem is not found or user is not author', async () => {
            prismaMock.problem.findUnique.mockResolvedValue(null);
            await expect(service.markAsSolved('id', 'user')).rejects.toThrow(NotFoundException);
        });

        it('should update status to SOLVED', async () => {
            prismaMock.problem.findUnique.mockResolvedValue({ id: '1' } as any);
            prismaMock.problem.update.mockResolvedValue({ id: '1', status: 'SOLVED' } as any);

            await service.markAsSolved('1', 'user-1');
            expect(prismaMock.problem.update).toHaveBeenCalledWith(expect.objectContaining({
                data: { status: 'SOLVED' }
            }));
        });
    });

    describe('handleCronDeleteSolvedProblems', () => {
        afterEach(() => jest.useRealTimers());

        it('should delete only problems solved more than 30 days ago', async () => {
            jest.useFakeTimers().setSystemTime(new Date('2026-03-31T00:00:00Z'));

            await service.handleCronDeleteSolvedProblems();

            expect(prismaMock.problem.deleteMany).toHaveBeenCalledWith({
                where: {
                    status: 'SOLVED',
                    updatedAt: { lt: new Date('2026-03-01T00:00:00Z') },
                },
            });
        });
    });
});
