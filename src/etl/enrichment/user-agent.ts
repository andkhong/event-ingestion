/**
 * Parse user agent string to extract browser, device, and OS info.
 * Simple implementation without external dependencies.
 */
export interface ParsedUserAgent {
    browser: string;
    device: string;
    os: string;
}

export function parseUserAgent(userAgent: string | undefined): ParsedUserAgent {
    if (!userAgent) {
        return { browser: 'Unknown', device: 'Unknown', os: 'Unknown' };
    }

    return {
        browser: detectBrowser(userAgent),
        device: detectDevice(userAgent),
        os: detectOS(userAgent),
    };
}

function detectBrowser(ua: string): string {
    if (ua.includes('Firefox')) return 'Firefox';
    if (ua.includes('Edg')) return 'Edge';
    if (ua.includes('Chrome')) return 'Chrome';
    if (ua.includes('Safari')) return 'Safari';
    if (ua.includes('Opera') || ua.includes('OPR')) return 'Opera';
    return 'Unknown';
}

function detectDevice(ua: string): string {
    if (ua.includes('Mobile')) return 'Mobile';
    if (ua.includes('Tablet')) return 'Tablet';
    return 'Desktop';
}

function detectOS(ua: string): string {
    if (ua.includes('Windows')) return 'Windows';
    if (ua.includes('Mac OS')) return 'macOS';
    if (ua.includes('Linux')) return 'Linux';
    if (ua.includes('Android')) return 'Android';
    if (ua.includes('iOS') || ua.includes('iPhone') || ua.includes('iPad')) return 'iOS';
    return 'Unknown';
}
