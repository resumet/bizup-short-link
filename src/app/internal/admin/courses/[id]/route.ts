import { ownerRoute } from '@/lib/route';
import { handleAdminDeleteCourse, handleAdminUpdateCourse } from '@/lib/handlers/admin';

export const dynamic = 'force-dynamic';

export const PATCH = ownerRoute(handleAdminUpdateCourse);
export const DELETE = ownerRoute(handleAdminDeleteCourse);
