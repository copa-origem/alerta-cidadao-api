import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateProblemDto } from './create-problem.dto';

const valid = {
    description: 'Deep pothole on the street',
    latitude: -12.97,
    longitude: -38.5,
    issueTypeId: 'cc6b4a21-9a9f-43eb-aa93-c90d82e79677',
};

const invalidFields = async (overrides: object) => {
    const errors = await validate(plainToInstance(CreateProblemDto, { ...valid, ...overrides }));
    return errors.map((error) => error.property);
};

describe('CreateProblemDto', () => {
    it.each([
        [{}],
        [{ imageUrl: '' }],
        [{ imageUrl: 'data:image/jpeg;base64,/9j/4AAQ' }],
    ])('should accept %j', async (overrides) => {
        await expect(invalidFields(overrides)).resolves.toEqual([]);
    });

    it.each([
        ['imageUrl', { imageUrl: '/usr/src/app/photo.png' }],
        ['imageUrl', { imageUrl: 'https://example.com/photo.png' }],
        ['imageUrl', { imageUrl: 'data:text/html;base64,PGh0bWw+' }],
        ['latitude', { latitude: 91 }],
        ['longitude', { longitude: -181 }],
        ['description', { description: '' }],
    ])('should reject an invalid %s', async (field, overrides) => {
        await expect(invalidFields(overrides)).resolves.toEqual([field]);
    });
});
