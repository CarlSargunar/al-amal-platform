import prisma from '../config/db.js';
import { CustomError } from '../middlewares/error.js';

const ROLES = ['PATIENT', 'ORGANIZATION', 'DONOR'];

export const assignRoleToUser = async (userId, role) => {
    if (!ROLES.includes(role)) {
        throw new CustomError({ message: 'invalid role', status: 400 });
    }

    // The role decides what a user can read, so it is fixed once they have a profile.
    const { count } = await prisma.user.updateMany({
        where: { id: userId, patient: null, organization: null, donor: null },
        data: { role },
    });
    if (count === 0) {
        throw new CustomError({ message: 'role can no longer be changed', status: 409 });
    }

    return { message: 'role assigned successfully', userId, role };
}
