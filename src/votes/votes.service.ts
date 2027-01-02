import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateVoteDto } from './dto/create-vote.dto';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, VoteType } from '@prisma/client';

const VOTES_TO_HIDE_PROBLEM = 3;

@Injectable()
export class VotesService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, createVoteDto: CreateVoteDto) {
    const { problemId } = createVoteDto;

    const existingVote = await this.prisma.vote.findUnique({
      where: {
        userId_problemId: {
          userId: userId,
          problemId: problemId,
        },
      },
    });

    if (existingVote) {
      throw new ConflictException("You already voted on this problem.");
    }

    try {
      return await this.registerVote(userId, createVoteDto);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException("You already voted on this problem.");
        }
        if (error.code === 'P2003' || error.code === 'P2025') {
          throw new NotFoundException('Problem not found.');
        }
      }
      throw error;
    }
  }

  private registerVote(userId: string, { problemId, type }: CreateVoteDto) {
    return this.prisma.$transaction(async (tx) => {
      const visibleProblem = await tx.problem.findFirst({
        where: { id: problemId, hiddenAt: null },
        select: { id: true },
      });

      if (!visibleProblem) {
        throw new NotFoundException('Problem not found.');
      }

      const vote = await tx.vote.create({
        data: { userId, problemId, type },
      });

      if (type !== VoteType.NON_EXISTENT) {
        return { vote, problemHidden: false };
      }

      const problem = await tx.problem.update({
        where: { id: problemId },
        data: { votesNotExistsCount: { increment: 1 } },
      });

      if (problem.votesNotExistsCount < VOTES_TO_HIDE_PROBLEM) {
        return { vote, problemHidden: false };
      }

      await tx.problem.update({
        where: { id: problemId },
        data: { hiddenAt: new Date() },
      });
      return { vote, problemHidden: true };
    });
  }
}
