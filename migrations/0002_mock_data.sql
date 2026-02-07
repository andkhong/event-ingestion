-- Mock data for demo
-- Insert sample events with various event types

-- User signups
INSERT INTO events (id, organization_id, event_type, timestamp, received_at, data, metadata, status, workflow_ids) VALUES
('evt_demo_001', 'org_demo', 'user.signup', datetime('now', '-1 day'), datetime('now', '-1 day'), 
 '{"email": "mike.chen@startup.io", "name": "Mike Chen", "plan": "starter"}',
 '{"userAgent": "Mozilla/5.0 Chrome/120.0", "browser": "Chrome", "device": "Desktop", "os": "macOS", "country": "US"}',
 'completed', '[]'),

('evt_demo_002', 'org_demo', 'user.signup', datetime('now', '-2 days'), datetime('now', '-2 days'),
 '{"email": "alex.kumar@techfirm.dev", "name": "Alex Kumar", "plan": "professional"}',
 '{"userAgent": "Mozilla/5.0 Firefox/121.0", "browser": "Firefox", "device": "Desktop", "os": "Windows", "country": "IN"}',
 'completed', '[]'),

('evt_demo_003', 'org_demo', 'user.signup', datetime('now', '-3 days'), datetime('now', '-3 days'),
 '{"email": "sophie.martin@healthcare.fr", "name": "Sophie Martin", "plan": "enterprise"}',
 '{"userAgent": "Mozilla/5.0 Safari/17.0", "browser": "Safari", "device": "Desktop", "os": "macOS", "country": "FR"}',
 'completed', '[]'),

('evt_demo_004', 'org_demo', 'user.signup', datetime('now', '-4 days'), datetime('now', '-4 days'),
 '{"email": "emma.wilson@saas.io", "name": "Emma Wilson", "plan": "starter"}',
 '{"userAgent": "Mozilla/5.0 Chrome/120.0", "browser": "Chrome", "device": "Mobile", "os": "iOS", "country": "UK"}',
 'completed', '[]'),

-- Email clicks
('evt_demo_010', 'org_demo', 'email.click', datetime('now', '-1 day'), datetime('now', '-1 day'),
 '{"email": "mike.chen@startup.io", "campaign": "Case Study Promo", "link": "https://example.com/case-study"}',
 '{"browser": "Chrome", "device": "Desktop", "os": "macOS", "country": "US"}',
 'completed', '[]'),

('evt_demo_011', 'org_demo', 'email.click', datetime('now', '-3 days'), datetime('now', '-3 days'),
 '{"email": "maria.garcia@retail.es", "campaign": "Webinar Follow-up", "link": "https://example.com/webinar-replay"}',
 '{"browser": "Chrome", "device": "Mobile", "os": "Android", "country": "ES"}',
 'completed', '[]'),

('evt_demo_012', 'org_demo', 'email.click', datetime('now', '-4 days'), datetime('now', '-4 days'),
 '{"email": "alex.kumar@techfirm.dev", "campaign": "Q4 Product Launch", "link": "https://example.com/product"}',
 '{"browser": "Firefox", "device": "Desktop", "os": "Windows", "country": "IN"}',
 'completed', '[]'),

('evt_demo_013', 'org_demo', 'email.click', datetime('now', '-4 days', '+2 hours'), datetime('now', '-4 days', '+2 hours'),
 '{"email": "rachel.green@media.co", "campaign": "Re-engagement", "link": "https://example.com/new-features"}',
 '{"browser": "Safari", "device": "Desktop", "os": "macOS", "country": "US"}',
 'completed', '[]'),

-- Page views
('evt_demo_020', 'org_demo', 'page.view', datetime('now', '-2 days'), datetime('now', '-2 days'),
 '{"email": "sarah.j@bigretail.com", "page": "/blog/marketing-tips", "title": "10 Marketing Tips"}',
 '{"browser": "Chrome", "device": "Desktop", "os": "Windows", "country": "US"}',
 'completed', '[]'),

('evt_demo_021', 'org_demo', 'page.view', datetime('now', '-5 days'), datetime('now', '-5 days'),
 '{"email": "anna.schmidt@enterprise.de", "page": "/case-studies", "title": "Customer Success Stories"}',
 '{"browser": "Edge", "device": "Desktop", "os": "Windows", "country": "DE"}',
 'completed', '[]'),

-- Lead score changes
('evt_demo_030', 'org_demo', 'lead.score_change', datetime('now', '-2 days'), datetime('now', '-2 days'),
 '{"email": "tom.baker@agency.com", "previousScore": 45, "newScore": 50, "change": 5, "reason": "Email engagement"}',
 '{"source": "automation"}',
 'completed', '[]'),

-- Form submissions
('evt_demo_040', 'org_demo', 'form.submit', datetime('now', '-3 days'), datetime('now', '-3 days'),
 '{"email": "jane.doe@acmecorp.com", "formName": "Whitepaper Download", "formId": "whitepaper-ai-2024"}',
 '{"browser": "Chrome", "device": "Desktop", "os": "macOS", "country": "US"}',
 'completed', '[]'),

('evt_demo_041', 'org_demo', 'form.submit', datetime('now', '-5 days'), datetime('now', '-5 days'),
 '{"email": "james.taylor@consulting.uk", "formName": "Whitepaper Download", "formId": "whitepaper-strategy"}',
 '{"browser": "Safari", "device": "Desktop", "os": "macOS", "country": "UK"}',
 'completed', '[]'),

-- Purchase
('evt_demo_050', 'org_demo', 'purchase.completed', datetime('now', '-4 days'), datetime('now', '-4 days'),
 '{"email": "alex.kumar@techfirm.dev", "plan": "Enterprise", "amount": 999, "currency": "USD"}',
 '{"browser": "Firefox", "device": "Desktop", "os": "Windows", "country": "IN"}',
 'completed', '[]'),

-- Webinar attendance
('evt_demo_060', 'org_demo', 'webinar.attended', datetime('now', '-5 days'), datetime('now', '-5 days'),
 '{"email": "tom.baker@agency.com", "webinarName": "Marketing Automation 101", "duration": 45}',
 '{"browser": "Chrome", "device": "Desktop", "os": "macOS", "country": "US"}',
 'completed', '[]'),

-- Email opens
('evt_demo_070', 'org_demo', 'email.open', datetime('now', '-5 days'), datetime('now', '-5 days'),
 '{"email": "chris.johnson@b2b.com", "campaign": "Case Study Promo", "subject": "See how Company X grew 300%"}',
 '{"device": "Mobile", "os": "iOS", "country": "US"}',
 'completed', '[]');

-- Insert sample workflows
INSERT INTO workflows (id, organization_id, name, description, enabled, trigger, actions, config) VALUES
('wf_demo_001', 'org_demo', 'Welcome Email Sequence', 'Send welcome email when a new user signs up',
 1,
 '{"eventType": "user.signup"}',
 '[{"id": "send-welcome", "type": "email", "order": 0, "config": {"to": "{{data.email}}", "subject": "Welcome to our platform, {{data.name}}!", "body": "<h1>Welcome aboard!</h1><p>Thanks for signing up. We are excited to have you.</p>"}}]',
 '{"executionMode": "sequential", "timeout": 30000, "continueOnError": false}'),

('wf_demo_002', 'org_demo', 'Enterprise Lead Alert', 'Notify sales when enterprise plan is purchased',
 1,
 '{"eventType": "purchase.completed", "conditions": [{"field": "data.plan", "operator": "eq", "value": "Enterprise"}]}',
 '[{"id": "notify-sales", "type": "webhook", "order": 0, "config": {"url": "https://hooks.slack.example.com/sales", "method": "POST", "body": {"text": "🎉 New Enterprise customer: {{data.email}}"}}}]',
 '{"executionMode": "sequential", "timeout": 30000, "continueOnError": false}'),

('wf_demo_003', 'org_demo', 'Webinar Follow-up', 'Send follow-up email after webinar attendance',
 1,
 '{"eventType": "webinar.attended"}',
 '[{"id": "followup-email", "type": "email", "order": 0, "config": {"to": "{{data.email}}", "subject": "Thanks for attending {{data.webinarName}}", "body": "<p>We hope you enjoyed the webinar! Here are the recording and slides.</p>"}}]',
 '{"executionMode": "sequential", "timeout": 30000, "continueOnError": false}');
