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
};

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
      omit: { id: true, password: true, createdAt: true, updatedAt: true },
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
      throw new UnauthorizedException('Email ou senha inválidos!');
    }

    const password = await bcrypt.hash(newPassword, 10);

    const update = this.prisma.driver.update({
      where: { id },
      data: { password },
      omit: { id: true, password: true, createdAt: true, updatedAt: true },
    });

    return update;
  }
}
