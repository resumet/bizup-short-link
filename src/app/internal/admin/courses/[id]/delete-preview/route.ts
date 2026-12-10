import { ownerRoute } from '@/lib/route';
import { handleAdminCourseDeletePreview } from '@/lib/handlers/admin';

export const dynamic = 'force-dynamic';

export const GET = ownerRoute(handleAdminCourseDeletePreview);
