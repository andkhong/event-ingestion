export interface Organization {
    id: string;
    name: string;
    apiKey: string;
    limits: OrganizationLimits;
    usage: OrganizationUsage;
    settings: OrganizationSettings;
    createdAt: string;
    updatedAt: string;
}

export interface OrganizationLimits {
    eventsPerMonth: number;
    workflowExecutionsPerMonth: number;
    maxWorkflows: number;
}

export interface OrganizationUsage {
    eventsThisMonth: number;
    workflowExecutionsThisMonth: number;
}

export interface OrganizationSettings {
    retentionDays: number;
    allowedEventTypes?: string[];
    webhookSigningSecret?: string;
}
