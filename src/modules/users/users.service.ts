import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { User } from './entities/user.entity'
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User as UserWithPass } from '../../common/types/user.interface';
import { toUser, toUserList } from './mappers/user.mapper';
import { UserPaginationDto } from './dto/user-pagination.dto';
import { metaPagination } from '../../utils/response';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>
  ) {}

  async create(
    createUserDto: CreateUserDto
  ): Promise<Omit<User, 'password' | 'salt'>> {
    const user = this.userRepo.create(createUserDto);
    const addedUser = await this.userRepo.save(user);

    return toUser(addedUser);
  }

  async findAll({
    name,
    paginationDto
  }: {
    name?: string;
    paginationDto?: UserPaginationDto;
  }): Promise<{
    data: Omit<User, 'password' | 'salt'>[];
    meta: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
    };
  }> {
    const page = Number(paginationDto?.page) || 1;
    const limit = Number(paginationDto?.limit) || 10;
    const users = await this.userRepo.find(
      {
        where: {
          ...(name
          ? { name: `%${name}%` }
          : {})
        },
        skip: (page - 1) * limit,
        take: limit,
        order: {
          name: 'ASC'
        }
      }
    )

    const count = await this.userRepo.count(
      {
        where: {
          ...(name
            ? { name: `%${name}%` }
            : {})
        }
      }
    )

    return {
      data: toUserList(users),
      meta: metaPagination(count, page, limit)
    };
  }

  async findOne(id: number): Promise<Omit<User, 'password' | 'salt'> | null> {
    const user = await this.userRepo.findOne({
      where: {
        id
      }
    });

    if (!user) {
      return null;
    }

    return toUser(user);
  }

  async findEmail(email: string): Promise<UserWithPass | null> {
    return this.userRepo.findOne({
      where: {
        email
      },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        salt: true
      }
    });
  }

  async update(
    id: number,
    updateUserInput: UpdateUserDto
  ): Promise<Omit<User, 'password' | 'salt'>> {
    const user = await this.userRepo.update(id, updateUserInput);

    return toUser(user);
  }

  async remove(id: number) {
    const user = await this.userRepo.delete(id);

    if (!user) {
      return false;
    }

    return true;
  }

  async deleteTestingUser(email: string[]) {
    const user = await this.userRepo.delete({
      email: In(email)
    })

    if (!user) {
      return false;
    }

    return true;
  }
}
