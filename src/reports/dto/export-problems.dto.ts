import { ApiProperty } from '@nestjs/swagger';
import { StatusType } from '@prisma/client';
import { IsEnum, IsISO8601, IsOptional, IsUUID, Matches, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export class ReportFiltersDto {
    @ApiProperty({ enum: StatusType, example: 'OPEN', description: "Problem status to report", required: false})
    @IsOptional()
    @IsEnum(StatusType)
    status?: StatusType;

    @ApiProperty({ example: 'cc6b4a21-9a9f-43eb-aa93-c90d82e79677', description: "Category id", required: false})
    @IsOptional()
    @IsUUID()
    categoryId?: string;

    @ApiProperty({ example: '2025-12-01', description: "Start date of the report", required: false})
    @IsOptional()
    @Matches(DATE_ONLY)
    @IsISO8601({ strict: true })
    startDate?: string;

    @ApiProperty({ example: '2026-01-01', description: "Last day of the report, inclusive", required: false})
    @IsOptional()
    @Matches(DATE_ONLY)
    @IsISO8601({ strict: true })
    endDate?: string;
}

export class ExportReportDto {
    @ApiProperty({ type: ReportFiltersDto })
    @ValidateNested()
    @Type(() => ReportFiltersDto)
    filters: ReportFiltersDto;
}