import { createZodDto } from 'nestjs-zod';
import { CreateArtworkSchema } from '../schemas/create-artwork.schema.js';

export class CreateOneArtworkDto extends createZodDto(CreateArtworkSchema) {}
