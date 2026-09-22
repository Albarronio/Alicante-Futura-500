import { Injectable, OnModuleInit, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer, CustomerRole } from 'src/customers/customer.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(Customer)
    private customersRepo: Repository<Customer>,
    private jwtService: JwtService,
  ) {}

  async onModuleInit() {
    const adminEmail = 'admin@admin.com';
    const adminPassword = '123456';
    let admin = await this.customersRepo.findOne({ where: { email: adminEmail } });

    if (!admin) {
      admin = this.customersRepo.create({
        name: 'Administrador',
        email: adminEmail,
        phone: '600000000',
        password: await bcrypt.hash(adminPassword, 10),
        role: CustomerRole.ADMIN,
        businessId: 1,
      });
      await this.customersRepo.save(admin);
      this.logger.log(`Cuenta administradora creada: "${adminEmail}"`);
      return;
    }

    if (admin.role !== CustomerRole.ADMIN) {
      admin.role = CustomerRole.ADMIN;
      await this.customersRepo.save(admin);
      this.logger.log(`Rol admin restaurado para "${adminEmail}"`);
    }
  }

  async login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const user = await this.customersRepo.findOne({
      where: { email: normalizedEmail },
    });

    if (!user) {
      this.logger.warn(`Login fallido: no existe usuario con email "${normalizedEmail}"`);
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    if (!user.password) {
      this.logger.warn(`Login fallido: el usuario "${normalizedEmail}" no tiene contraseña`);
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const looksHashed = /^\$2[aby]\$\d{2}\$/.test(user.password ?? '');
    const isValid = looksHashed
      ? await bcrypt.compare(password, user.password)
      : password === user.password;

    if (!isValid) {
      this.logger.warn(`Login fallido: contraseña incorrecta para el usuario "${normalizedEmail}"`);
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    if (!looksHashed) {
      user.password = await bcrypt.hash(password, 10);
      await this.customersRepo.save(user);
      this.logger.warn(`Contraseña heredada migrada a bcrypt para "${normalizedEmail}"`);
    }

    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    this.logger.log(`Login correcto para el usuario "${normalizedEmail}" (id: ${user.id})`);

    return { access_token: token };
  }
}
