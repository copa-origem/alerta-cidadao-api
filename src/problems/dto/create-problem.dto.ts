import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, MaxLength, Min } from 'class-validator';

const IMAGE_DATA_URI_OR_EMPTY = /^(data:image\/[a-z0-9.+-]+;base64,|$)/i;

export class CreateProblemDto {
    @ApiProperty({
        description: 'The detailed description of the problem.',
        example: 'Deep pothole on the street, dangerous for motorcycles.',
    })
    @IsString()
    @IsNotEmpty()
    @MaxLength(2000)
    description: string;

    @ApiProperty({ example: -23.550520, description: 'Latitude of the location'})
    @IsNumber()
    @Min(-90)
    @Max(90)
    latitude: number;

    @ApiProperty({ example: -46.633308, description: 'Longitude of the location'})
    @IsNumber()
    @Min(-180)
    @Max(180)
    longitude: number;

    @ApiProperty({
        description: 'UUID of the problem type.',
        example: 'cc6b4a21-9a9f-43eb-aa93-c90d82e79677',
    })
    @IsUUID()
    issueTypeId: string;

    @ApiPropertyOptional({
        description: 'Photo as a base64 data URI.',
        example: 'data:image/png;base64,iVBORw0KGgo=',
    })
    @IsOptional()
    @IsString()
    @Matches(IMAGE_DATA_URI_OR_EMPTY, { message: 'imageUrl must be a base64 image data URI' })
    imageUrl?: string;
}
