import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer, CustomerRole } from './customer.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { GetNextAppointment } from './dto/get-next-appointment';


@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer)
    private readonly customersRepository: Repository<Customer>,
  ) {}

  findAll() {
    return this.customersRepository.find();
  }

  findOne(id: number) {
    return this.customersRepository.findOneBy({ id });
  }

  async create(createCustomerDto: CreateCustomerDto) {
    const email = createCustomerDto.email.trim().toLowerCase();
    const phone = createCustomerDto.phone?.trim() || undefined;

    const existing = await this.customersRepository.findOne({
      where: { email },
    });
    if (existing) {
      throw new ConflictException(`Ya existe un usuario con el email "${email}"`);
    }

    if (phone) {
      const existingPhone = await this.customersRepository.findOne({
        where: { phone },
      });
      if (existingPhone) {
        throw new ConflictException(`Ya existe un usuario con el teléfono "${phone}"`);
      }
    }

    const customer = this.customersRepository.create({
      ...createCustomerDto,
      email,
      phone,
    });
    const savedCustomer = await this.customersRepository.save(customer);
    const { password: _, ...safeCustomer } = savedCustomer;
    return safeCustomer;
  }

  async update(id: number, updateCustomerDto: UpdateCustomerDto) {
    const customer = await this.customersRepository.findOneBy({ id });

    if (!customer) {
      throw new NotFoundException(`No existe el cliente con id ${id}`);
    }

    const updatedCustomer = this.customersRepository.merge(
      customer,
      updateCustomerDto,
    );

    return this.customersRepository.save(updatedCustomer);
  }

  async remove(id: number) {
    const customer = await this.customersRepository.findOneBy({ id });

    if (!customer) {
      throw new NotFoundException(`No existe el cliente con id ${id}`);
    }

    await this.customersRepository.remove(customer);

    return { message: `Cliente ${id} eliminado correctamente` };
  }

  async getNextAppointment() {
    const now = new Date();

    const customers = await this.customersRepository
      .createQueryBuilder('customer')
      .leftJoin('customer.appointment', 'appointment')
      .addSelect('MIN(appointment.date)', 'nextAppointment')
      .where('appointment.date > :now', { now })
      .groupBy('customer.id')
      .getRawMany();

    return customers;
  }

  async updateRole(id: number, newRole: CustomerRole) {
    const customer = await this.customersRepository.findOneBy({ id });

    if (!customer) {
      throw new NotFoundException('No se encontró ningún usuario con el ID ${id}');
    }

    await this.customersRepository.update(id, { role: newRole });

    return {
      message: 'El rol del usuario con ID ${id} ha sido actualizado a [${newRole}] con éxito.',
    }
  }
}
