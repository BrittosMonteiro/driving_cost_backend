import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthenticateDto } from './dto/auth.dto';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { DUMMY_HASH } from './dummy-hash';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  signToken(user: { id: string; email: string; tokenVersion: number }) {
    return this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      ver: user.tokenVersion,
    });
  }

  async authenticateUser({ email, password }: AuthenticateDto) {
    const user = await this.prisma.driver.findUnique({
      where: { email },
    });

    // Compara mesmo sem usuário, para o tempo de resposta não revelar se existe.
    const passwordMatches = await bcrypt.compare(
      password,
      user?.password ?? DUMMY_HASH,
    );

    if (!user || !passwordMatches) {
      throw new UnauthorizedException('Email ou senha inválidos!');
    }

    const accessToken = await this.signToken(user);

    return {
      accessToken,
      user: {
        name: user.name,
        surname: user.surname,
        email: user.email,
      },
    };
  }
}
