import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthenticateDto } from './dto/auth.dto';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  signToken(user: { id: string; email: string }) {
    return this.jwtService.signAsync({ sub: user.id, email: user.email });
  }

  async authenticateUser({ email, password }: AuthenticateDto) {
    const user = await this.prisma.driver.findUnique({
      where: { email },
    });

    const passwordMatches = user
      ? await bcrypt.compare(password, user.password)
      : false;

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
