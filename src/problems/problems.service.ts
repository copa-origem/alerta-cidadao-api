import { BadRequestException, Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CreateProblemDto } from './dto/create-problem.dto';
import { PrismaService } from '../prisma/prisma.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CloudinaryService } from '../cloudinary/cloudinary.service';

const MAX_PAGE_SIZE = 100;

const SOLVED_RETENTION_DAYS = 30;

const PUBLIC_PROBLEM_FIELDS = {
  id: true,
  description: true,
  imageUrl: true,
  latitude: true,
  longitude: true,
  status: true,
  issueTypeId: true,
  issueType: true,
  votesNotExistsCount: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ProblemSelect;

@Injectable()
export class ProblemsService {
  constructor(
    private prisma: PrismaService,
    private cloudinary: CloudinaryService,
  ) {}

  async create(userId: string, createProblemDto: CreateProblemDto) {
    const issueType = await this.prisma.issueType.findUnique({
      where: { id: createProblemDto.issueTypeId },
      select: { id: true },
    });

    if (!issueType) {
      throw new BadRequestException('Issue type not found.');
    }

    let finalImageUrl = "";

    if (createProblemDto.imageUrl) {
      finalImageUrl = await this.cloudinary.uploadBase64(createProblemDto.imageUrl);
    }

    const newProblem = await this.prisma.problem.create({
      data: {
        description: createProblemDto.description,
        latitude: createProblemDto.latitude,
        longitude: createProblemDto.longitude,
        imageUrl: finalImageUrl,

        issueType: {
          connect: { id: createProblemDto.issueTypeId }
        },
        author: {
          connect: { id: userId }
        }
      },
      include: {
        issueType: true,
      }
    });

    return newProblem;
  }

  async findAll(requestedPage: number, requestedLimit: number) {
    const page = Math.max(requestedPage, 1);
    const limit = Math.min(Math.max(requestedLimit, 1), MAX_PAGE_SIZE);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.problem.findMany({
        skip: skip,
        take: limit,
        select: PUBLIC_PROBLEM_FIELDS,
        orderBy: { createdAt: 'desc'}
      }),

      this.prisma.problem.count()
    ]);
    return {
      data: items,
      meta: {
        total,
        page,
        lastPage: Math.ceil(total/limit),
        limit
      }
    };
  }

  async findAllForMap() {
    return await this.prisma.problem.findMany({
      select: {
        id: true,
        latitude: true,
        longitude: true,
        imageUrl: true,
        description: true,
        votesNotExistsCount: true,
        issueType: {
          select: {
            id: true,
            title: true
          }
        }
      },
      where: {
        status: 'OPEN'
      }
    });
  }

  async findUserProblems(id: string) {
    return await this.prisma.problem.findMany ({
      where: {
        authorId: id
      },
      include: {
        issueType: true
      }
    });
  }

  async remove(id: string, userId: string) {
    const problem = await this.prisma.problem.findUnique({
      where: { id },
    });

    if (!problem) {
      throw new NotFoundException("Problem not found.")
    }

    if (problem.authorId !== userId) {
      throw new ForbiddenException('You do not have permission to delete this problem.')
    }

    return await this.prisma.problem.delete({
      where: { id },
    });
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async handleCronDeleteSolvedProblems() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - SOLVED_RETENTION_DAYS);

    await this.prisma.problem.deleteMany({
      where: {
        status: 'SOLVED',
        updatedAt: { lt: cutoff },
      },
    });
  }

  async markAsSolved(id: string, userId: string) {
    const problem = await this.prisma.problem.findUnique({
      where: {id: id, authorId: userId}
    });

    if (!problem) {
      throw new NotFoundException("problem not found.");
    }

    return await this.prisma.problem.update({
      where: {id: id, authorId: userId},
      data: {
        status: "SOLVED"
      }
    })

  }
}
