import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'node:crypto';
import { DUMMY_HASH } from '../auth/dummy-hash';
import { PrismaService } from '../prisma/prisma.service';
import { ConfirmResetDto } from './confirm-reset.dto';
import { EmailSender } from '../email/email-sender';

const CODE_TTL_MS = 15 * 60 * 1000; // 15 minutos
const MAX_ATTEMPTS = 5;

// Limite por conta, no banco: vale mesmo que os pedidos venham de vários IPs.
// Com 5 tentativas por código, são no máximo 50 palpites por dia em 1 milhão.
const MAX_CODES_PER_DAY = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

@Injectable()
export class RecoverPasswordService {
  private readonly logger = new Logger(RecoverPasswordService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly emailSender: EmailSender,
  ) {}

  // A resposta é a mesma exista ou não a conta, para não revelar cadastros.
  async requestReset(email: string) {
    // Antes de tudo: sem envio, um código gravado só serviria para adivinhação.
    if (!this.emailSender.available) {
      throw new ServiceUnavailableException(
        'Envio de e-mail indisponível no momento',
      );
    }

    // crypto.randomInt é seguro; Math.random não é.
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const codeHash = await bcrypt.hash(code, 10);

    const driver = await this.prisma.driver.findUnique({ where: { email } });

    if (driver && (await this.saveCode(driver.id, codeHash))) {
      try {
        await this.emailSender.send({
          to: email,
          subject: 'Código de recuperação de senha',
          text: `Seu código é ${code}. Ele expira em 15 minutos. Se não foi você, ignore este e-mail.`,
        });
      } catch (error) {
        this.logger.error('Falha ao enviar código de recuperação', error);
      }
    }

    return { status: 'REQUESTED' };
  }

  async confirmReset({ email, code, newPassword }: ConfirmResetDto) {
    const driver = await this.prisma.driver.findUnique({ where: { email } });
    const request = driver ? await this.claimAttempt(driver.id) : null;

    const matches = await bcrypt.compare(code, request?.codeHash ?? DUMMY_HASH);

    if (!driver || !request || !matches) throw this.invalidCode();

    const password = await bcrypt.hash(newPassword, 10);

    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.passwordReset.updateMany({
        where: { id: request.id, usedAt: null },
        data: { usedAt: new Date() },
      });
      // Outra requisição já usou o código.
      if (count === 0) throw this.invalidCode();

      await tx.driver.update({
        where: { id: driver.id },
        data: { password, tokenVersion: { increment: 1 } },
      });
    });

    return { status: 'COMPLETED' };
  }

  /** Troca o código ativo; devolve false se a conta atingiu o limite diário. */
  private saveCode(driverId: string, codeHash: string): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      // Trava o motorista: pedidos simultâneos não passam juntos pelo limite.
      await tx.$queryRaw`SELECT "id" FROM "Driver" WHERE "id" = ${driverId} FOR UPDATE`;

      const recent = await tx.passwordReset.count({
        where: { driverId, createdAt: { gt: new Date(Date.now() - DAY_MS) } },
      });
      if (recent >= MAX_CODES_PER_DAY) return false;

      await tx.passwordReset.updateMany({
        where: { driverId, usedAt: null },
        data: { usedAt: new Date() },
      });
      await tx.passwordReset.create({
        data: {
          driverId,
          codeHash,
          expiresAt: new Date(Date.now() + CODE_TTL_MS),
        },
      });
      return true;
    });
  }

  /**
   * Conta a tentativa antes de conferir o código, numa única instrução:
   * requisições simultâneas não conseguem passar de MAX_ATTEMPTS.
   */
  private async claimAttempt(driverId: string) {
    const request = await this.prisma.passwordReset.findFirst({
      where: { driverId, usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!request) return null;

    const { count } = await this.prisma.passwordReset.updateMany({
      where: {
        id: request.id,
        usedAt: null,
        attempts: { lt: MAX_ATTEMPTS },
      },
      data: { attempts: { increment: 1 } },
    });

    return count === 1 ? request : null;
  }

  private invalidCode() {
    return new BadRequestException('Código inválido ou expirado');
  }
}
