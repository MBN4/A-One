import { prisma } from "@/server/db/prisma";
import { notFound } from "@/server/utils/httpError";
import type { CreateAddressInput, UpdateAddressInput } from "@/server/validators/account";

export interface AddressDTO {
  id: string;
  line1: string;
  city: string;
  phone: string;
  isDefault: boolean;
}

export async function listAddresses(customerId: string): Promise<AddressDTO[]> {
  return prisma.address.findMany({
    where: { customerId },
    select: { id: true, line1: true, city: true, phone: true, isDefault: true },
    orderBy: [{ isDefault: "desc" }, { id: "asc" }],
  });
}

export async function createAddress(
  customerId: string,
  input: CreateAddressInput
): Promise<AddressDTO> {
  const shouldBeDefault = input.isDefault ?? false;

  return prisma.$transaction(async (tx) => {
    if (shouldBeDefault) {
      await tx.address.updateMany({ where: { customerId }, data: { isDefault: false } });
    } else {
      const count = await tx.address.count({ where: { customerId } });
      if (count === 0) {
        // First address is always the default.
        input = { ...input, isDefault: true };
      }
    }
    return tx.address.create({
      data: { customerId, line1: input.line1, city: input.city, phone: input.phone, isDefault: input.isDefault ?? false },
      select: { id: true, line1: true, city: true, phone: true, isDefault: true },
    });
  });
}

export async function updateAddress(
  customerId: string,
  addressId: string,
  input: UpdateAddressInput
): Promise<AddressDTO> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.address.findFirst({ where: { id: addressId, customerId } });
    if (!existing) throw notFound("Address not found");

    if (input.isDefault) {
      await tx.address.updateMany({ where: { customerId }, data: { isDefault: false } });
    }

    return tx.address.update({
      where: { id: addressId },
      data: {
        ...(input.line1 !== undefined && { line1: input.line1 }),
        ...(input.city !== undefined && { city: input.city }),
        ...(input.phone !== undefined && { phone: input.phone }),
        ...(input.isDefault !== undefined && { isDefault: input.isDefault }),
      },
      select: { id: true, line1: true, city: true, phone: true, isDefault: true },
    });
  });
}

export async function deleteAddress(customerId: string, addressId: string): Promise<void> {
  const existing = await prisma.address.findFirst({ where: { id: addressId, customerId } });
  if (!existing) throw notFound("Address not found");
  await prisma.address.delete({ where: { id: addressId } });
  // If deleted address was the default, promote the next one.
  if (existing.isDefault) {
    const next = await prisma.address.findFirst({ where: { customerId }, orderBy: { id: "asc" } });
    if (next) await prisma.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
}
