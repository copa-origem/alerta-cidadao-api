import { VoteType, type User } from '@prisma/client';
import type { Cache } from 'cache-manager';
import { mockDeep } from 'jest-mock-extended';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { VotesController } from './votes.controller';
import { VotesService } from './votes.service';

describe('VotesController', () => {
  const dto = { problemId: 'prob-1', type: VoteType.NON_EXISTENT };
  const user = { id: 'user-1' } as User;
  const vote = { id: 'vote-1', userId: user.id, createdAt: new Date(), ...dto };

  const setup = (problemRemoved: boolean) => {
    const service = mockDeep<VotesService>();
    const gateway = mockDeep<NotificationsGateway>();
    const cache = mockDeep<Cache>();
    service.create.mockResolvedValue({ vote, problemRemoved });
    return { gateway, cache, controller: new VotesController(service, gateway, cache) };
  };

  it('should clear the cache and return the vote', async () => {
    const { controller, cache, gateway } = setup(false);

    await expect(controller.create(dto, user)).resolves.toEqual(vote);
    expect(cache.clear).toHaveBeenCalledTimes(1);
    expect(gateway.notifyAll).not.toHaveBeenCalled();
  });

  it('should tell the clients when the problem is removed', async () => {
    const { controller, cache, gateway } = setup(true);

    await controller.create(dto, user);
    expect(cache.clear).toHaveBeenCalledTimes(1);
    expect(gateway.notifyAll).toHaveBeenCalledWith('map-remove', { id: 'prob-1' });
  });
});
