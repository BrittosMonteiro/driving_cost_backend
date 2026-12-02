import { BadRequestException, Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { randomInt } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service'; // ajuste ao seu projeto
import { ConfirmResetDto } from './confirm-reset.dto';
import { EmailSender } from '../email/email-sender';

const CODE_TTL_MS = 15 * 60 * 1000; // 15 minutos
const MAX_ATTEMPTS = 5;

@Injectable()
export class RecoverPasswordService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly emailSender: EmailSender,
  ) {}

  async requestReset(email: string) {
    const driver = await this.prisma.driver.findUnique({ where: { email } });
    if (!driver) return { status: 'FAILED' };

    // crypto.randomInt é seguro; Math.random não é.
    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const codeHash = await bcrypt.hash(code, 10);

    await this.prisma.$transaction([
      this.prisma.passwordReset.updateMany({
        where: { driverId: driver.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      this.prisma.passwordReset.create({
        data: {
          driverId: driver.id,
          codeHash,
          expiresAt: new Date(Date.now() + CODE_TTL_MS),
        },
      }),
    ]);

    await this.emailSender.send({
      to: email,
      subject: 'Código de recuperação de senha',
      text: `Seu código é ${code}. Ele expira em 15 minutos. Se não foi você, ignore este e-mail.`,
    });

    return { status: 'REQUESTED' };
  }

  async confirmReset({ email, code, newPassword }: ConfirmResetDto) {
    const invalid = new BadRequestException('Código inválido ou expirado');

    const driver = await this.prisma.driver.findUnique({ where: { email } });
    if (!driver) throw invalid;

    const request = await this.prisma.passwordReset.findFirst({
      where: {
        driverId: driver.id,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (!request || request.attempts >= MAX_ATTEMPTS) throw invalid;

    const matches = await bcrypt.compare(code, request.codeHash);

    if (!matches) {
      await this.prisma.passwordReset.update({
        where: { id: request.id },
        data: { attempts: { increment: 1 } },
      });
      throw invalid;
    }

    const password = await bcrypt.hash(newPassword, 10);

    await this.prisma.$transaction([
      this.prisma.driver.update({
        where: { id: driver.id },
        data: { password, tokenVersion: { increment: 1 } },
      }),

      this.prisma.passwordReset.update({
        where: { id: request.id },
        data: { usedAt: new Date() },
      }),
    ]);

    return { status: 'COMPLETED' };
  }
}
