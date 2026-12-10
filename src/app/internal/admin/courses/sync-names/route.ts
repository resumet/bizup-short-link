import { ownerRoute } from '@/lib/route';
import { handleAdminSyncCourseNames } from '@/lib/handlers/admin';

export const dynamic = 'force-dynamic';

export const POST = ownerRoute(handleAdminSyncCourseNames);
