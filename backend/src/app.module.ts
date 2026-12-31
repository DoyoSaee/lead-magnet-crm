import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module';
import { CampaignsModule } from './campaigns/campaigns.module';
import { HtmlFilesModule } from './html-files/html-files.module';
import { PrismaModule } from './prisma/prisma.module';
import { PublicFormsModule } from './public-forms/public-forms.module';
import { StatsModule } from './stats/stats.module';
import { SubmissionsModule } from './submissions/submissions.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 60 }]),
    PrismaModule,
    AuthModule,
    HtmlFilesModule,
    CampaignsModule,
    PublicFormsModule,
    SubmissionsModule,
    StatsModule,
  ],
})
export class AppModule {}
