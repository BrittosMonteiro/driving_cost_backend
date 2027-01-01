import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { CreateAccountDto } from './dto/create-account.dto';
import { ChangePasswordDto, UpdateAccountDto } from './dto/update-account.dto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from '../auth/auth.service';

const publicSelect = {
  id: true,
  email: true,
  name: true,
  surname: true,
  tokenVersion: true,
};

const privateFields = {
  id: true,
  password: true,
  tokenVersion: true,
  createdAt: true,
  updatedAt: true,
} as const;

@Injectable()
export class AccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
  ) {}

  async create(dto: CreateAccountDto) {
    const existing = await this.prisma.driver.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('E-mail já cadastrado');
    }

    const password = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.driver.create({
      data: { ...dto, password },
      select: publicSelect,
    });

    const accessToken = await this.authService.signToken(user);

    return {
      accessToken,
      user: {
        name: user.name,
        surname: user.surname,
        email: user.email,
      },
    };
  }

  async getById(id: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id },
      select: {
        name: true,
        surname: true,
        email: true,
        preferredWeekdayStart: true,
        targetKilometersPerDay: true,
        targetPerKilometer: true,
        workingDaysPerWeek: true,
      },
    });

    if (!driver) throw new UnauthorizedException();
    return { data: driver };
  }

  async update(id: string, dto: UpdateAccountDto) {
    await this.getById(id);

    if (dto.email) {
      const other = await this.prisma.driver.findUnique({
        where: { email: dto.email },
      });
      if (other && other.id !== id) {
        throw new ConflictException('E-mail já cadastrado');
      }
    }

    return this.prisma.driver.update({
      where: { id },
      data: dto,
      omit: privateFields,
    });
  }

  async changePassword(
    id: string,
    { newPassword, currentPassword }: ChangePasswordDto,
  ) {
    const user = await this.prisma.driver.findUnique({
      where: { id },
    });

    const passwordMatches = user
      ? await bcrypt.compare(currentPassword, user.password)
      : false;

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Senha atual incorreta');
    }

    const password = await bcrypt.hash(newPassword, 10);

    const updated = await this.prisma.driver.update({
      where: { id },
      data: { password, tokenVersion: { increment: 1 } },
    });

    const accessToken = await this.authService.signToken(updated);

    return {
      accessToken,
      user: {
        name: updated.name,
        surname: updated.surname,
        email: updated.email,
        preferredWeekdayStart: updated.preferredWeekdayStart,
        targetPerKilometer: updated.targetPerKilometer,
        targetKilometersPerDay: updated.targetKilometersPerDay,
        workingDaysPerWeek: updated.workingDaysPerWeek,
      },
    };
  }
}
