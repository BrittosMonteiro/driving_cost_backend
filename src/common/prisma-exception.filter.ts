import {
  ArgumentsHost,
  Catch,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '../generated/prisma/client';

// Traduz erros conhecidos do Prisma; o resto segue como 500.
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(
    exception: Prisma.PrismaClientKnownRequestError,
    host: ArgumentsHost,
  ): void {
    switch (exception.code) {
      case 'P2002':
        return super.catch(
          new ConflictException('Registro já cadastrado'),
          host,
        );
      case 'P2025':
        return super.catch(
          new NotFoundException('Registro não encontrado'),
          host,
        );
      default:
        return super.catch(exception, host);
    }
  }
}
