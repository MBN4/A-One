import { prisma } from "@/server/db/prisma";
import type { UpdateProfileInput } from "@/server/validators/account";
import type { SafeCustomer } from "@/server/services/auth/customerAuth";

export async function updateProfile(
  customerId: string,
  input: UpdateProfileInput
): Promise<SafeCustomer> {
  const customer = await prisma.customer.update({
    where: { id: customerId },
    data: {
      name: input.name,
      ...(input.phone !== undefined && { phone: input.phone }),
    },
  });
  const { passwordHash: _pw, ...safe } = customer;
  return safe;
}
