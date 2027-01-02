import { Prisma } from '@prisma/client';
import { ReportFiltersDto } from './dto/export-problems.dto';

const BRASILIA_OFFSET = '-03:00';

export function buildReportWhere(filters: ReportFiltersDto = {}): Prisma.ProblemWhereInput {
    const { status, categoryId, startDate, endDate } = filters;
    const where: Prisma.ProblemWhereInput = { hiddenAt: null };

    if (status) {
        where.status = status;
    }

    if (categoryId) {
        where.issueType = { categoryId };
    }

    if (startDate || endDate) {
        where.createdAt = {
            ...(startDate && { gte: new Date(`${startDate}T00:00:00.000${BRASILIA_OFFSET}`) }),
            ...(endDate && { lte: new Date(`${endDate}T23:59:59.999${BRASILIA_OFFSET}`) }),
        };
    }

    return where;
}
