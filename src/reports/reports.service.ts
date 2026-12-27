import { Injectable, Inject, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PrismaService } from '../prisma/prisma.service';
import { ReportFiltersDto } from './dto/export-problems.dto';
import { buildReportWhere } from './report-filters';
import { renderReportPdf } from './report-pdf';

export interface ReportJob {
    jobId: string;
    userId: string;
    filters?: ReportFiltersDto;
    createdAt: Date;
}

@Injectable()
export class ReportsService {
    private readonly logger = new Logger(ReportsService.name);

    constructor(
        @Inject('RABBITMQ_SERVICE') private readonly client: ClientProxy,
        private readonly prisma: PrismaService,
    ) {}

    async requestReport(userId: string, filters?: ReportFiltersDto) {
        const jobId = crypto.randomUUID();
        const payload: ReportJob = { jobId, userId, filters, createdAt: new Date() };
        this.client.emit('generate-report', payload);
        return { message: 'Processing...', jobId, status: 'pending' };
    }

    async generatePdf(jobId: string, filters?: ReportFiltersDto): Promise<string> {
        this.logger.log(`Job ${jobId}: fetching problems`);

        const problems = await this.prisma.problem.findMany({
            where: buildReportWhere(filters),
            include: {
                issueType: {
                    include: {category: true}
                },
                author: true,
            },
            orderBy: { createdAt: 'desc' },
            take: 100
        });

        this.logger.log(`Job ${jobId}: found ${problems.length} problems, generating PDF`);

        const pdf = await renderReportPdf(problems);
        return `data:application/pdf;base64,${pdf.toString('base64')}`;
    }
}
