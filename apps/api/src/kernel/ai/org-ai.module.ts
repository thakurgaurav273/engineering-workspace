import { Global, Module } from "@nestjs/common";
import { OrgAiController } from "./org-ai.controller";
import { OrgAiService } from "./org-ai.service";

/** Global: every AI feature asks OrgAiService for a model instead of reading keys itself. */
@Global()
@Module({
  controllers: [OrgAiController],
  providers: [OrgAiService],
  exports: [OrgAiService],
})
export class OrgAiModule {}
