import { Module } from '@nestjs/common';
import { HtmlFilesController } from './html-files.controller';
import { HtmlFilesService } from './html-files.service';

@Module({
  controllers: [HtmlFilesController],
  providers: [HtmlFilesService],
})
export class HtmlFilesModule {}
