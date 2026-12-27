import { Controller, Post, Body, UseGuards, Inject } from '@nestjs/common';
import { VotesService } from './votes.service';
import { CreateVoteDto } from './dto/create-vote.dto';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import type { User } from '@prisma/client';
import { NotificationsGateway } from '../notifications/notifications.gateway';

@ApiTags('Votes')
@ApiBearerAuth()
@Controller('votes')
export class VotesController {
  constructor(
    private readonly votesService: VotesService,
    private readonly notificationsGateway: NotificationsGateway,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  @Post()
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Create a new vote on a problem'})
  @ApiResponse({ status: 201, description: 'Vote created successfully.'})
  @ApiResponse({ status: 401, description: 'Unauthorized request'})
  @ApiResponse({ status: 400, description: 'problemId must be a UUID'})
  @ApiResponse({ status: 400, description: 'Type must be CONFIRMATION or NON_EXISTENT'})
  @ApiResponse({ status: 404, description: 'Problem not found.'})
  @ApiResponse({ status: 409, description: 'You already voted on this problem.'})
  async create(@Body() createVoteDto: CreateVoteDto, @CurrentUser() user: User) {
    const { vote, problemRemoved } = await this.votesService.create(user.id, createVoteDto);
    await this.cacheManager.clear();

    if (problemRemoved) {
      this.notificationsGateway.notifyAll('map-remove', { id: createVoteDto.problemId });
      return { message: 'Problem deleted due to too many downvotes' };
    }

    return vote;
  }
}
