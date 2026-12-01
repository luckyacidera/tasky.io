export type OrganizationSummary = { id: number; name: string; ownerId: string; isOwner: boolean; isTabHidden: boolean; memberCount: number; taskCount: number; openTaskCount: number };
export type OrganizationDetails = { id: number; name: string; ownerId: string; isOwner: boolean; inviteCode: string | null; members: { userId: string; name: string; isActive: boolean; joinedAt: string }[] };
export type LeaderApplication = { id: number; name?: string; email?: string; reason: string; status: string; appliedAt: string };
export type OrganizationWorkspace = { isTeamLeader: boolean; application: LeaderApplication | null; organizations: OrganizationSummary[] };
