import { prisma } from "./prisma";

export async function recordAuditLog(params: {
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        targetType: params.targetType,
        targetId: params.targetId ?? null,
        detailsJson: (params.details ?? null) as any,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch (err) {
    console.error("Audit log write failed:", err);
  }
}
