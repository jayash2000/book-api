import argon2 from 'argon2';
import { LoginInput, RegisterInput } from '../schemas/auth.schema';
import { Prisma } from '../../generated/prisma/client';
import { AppError } from '../utils/app-error';
import { prisma } from '../lib/prisma';
import { generateAccessToken } from '../utils/jwt';

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  createdAt: true,
} as const;

let dummyHashPromise: Promise<string> | undefined;

const getDummyPasswordHash = async (): Promise<string> => {
  if (dummyHashPromise === null || dummyHashPromise === undefined) {
    dummyHashPromise = argon2.hash('not-a-real-account-password', {
      type: argon2.argon2id,
      memoryCost: 19_456,
      timeCost: 2,
      parallelism: 1,
    });
  }

  return dummyHashPromise;
};

export async function registerUser(data: RegisterInput) {
  const passwordHash = await argon2.hash(data.password, {
    type: argon2.argon2id,
    memoryCost: 19_456,
    timeCost: 2,
    parallelism: 1,
  });

  const { password, ...validData } = data;

  try {
    const user = await prisma.user.create({
      data: {
        ...validData,
        passwordHash,
      },
      select: publicUserSelect,
    });

    const accessToken = generateAccessToken(user);

    return { user, accessToken };
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      throw new AppError(409, 'An account with this email already exists');
    }

    throw error;
  }
}

export async function loginUser(data: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { email: data.email },
  });

  const verifyHash = user?.passwordHash ?? (await getDummyPasswordHash());

  const passwordMatches = await argon2.verify(verifyHash, data.password);

  if (!user || !passwordMatches) {
    throw new AppError(401, 'Invalid email or password');
  }

  const accessToken = generateAccessToken({ id: user.id, role: user.role });

  const { passwordHash, updatedAt, ...userWithoutPassword } = user;

  return { ...userWithoutPassword, accessToken };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: publicUserSelect,
  });

  if (!user) {
    throw new AppError(404, 'User not found');
  }

  return user;
}
