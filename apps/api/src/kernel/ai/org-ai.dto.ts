import { IsBoolean, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from "class-validator";

/** The key travels once, over HTTPS, to be verified and encrypted. It is never sent back. */
export class ConnectAiKeyDto {
  @IsString()
  @MinLength(20)
  @MaxLength(512)
  apiKey!: string;
}

export class SetAiModelDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  model!: string;
}

export class UpdateAiSettingsDto {
  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  /** A connected provider's id, or null for the platform default. */
  @IsOptional()
  @ValidateIf((_, v) => v !== null)
  @IsString()
  @MaxLength(40)
  provider?: string | null;
}
